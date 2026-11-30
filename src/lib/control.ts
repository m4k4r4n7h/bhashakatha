import type {
  AppUser,
  ChatMessage,
  ControlState,
  LanguageTag,
  LogEntry,
  LogLevel,
  ThemeId,
  UserGroup,
  UserRole,
  VoiceActivity
} from '../types';
import { uid } from './id';

export function deviceId(): string {
  const key = 'bhashakatha.device';
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = uid('dev');
    window.localStorage.setItem(key, id);
  }
  return id;
}

export function defaultControl(): ControlState {
  return {
    users: [],
    groups: [],
    messages: [],
    logs: [],
    voice: [],
    theme: 'classic',
    notice: '',
    updatedAt: new Date().toISOString()
  };
}

export function createUser(
  name: string,
  role: UserRole,
  village: string,
  language: LanguageTag,
  groupId: string | null = null,
  isFirst = false
): AppUser {
  const now = new Date().toISOString();
  return {
    id: uid('usr'),
    name: name.trim(),
    role: isFirst ? 'admin' : role,
    village: village.trim(),
    language,
    groupId,
    status: 'active',
    permissions: {
      record: isFirst || role !== 'observer',
      chat: true,
      extract: isFirst || role !== 'observer',
      admin: isFirst || role === 'admin'
    },
    deviceId: deviceId(),
    createdAt: now,
    lastSeen: now
  };
}

export function createGroup(name: string, code: string): UserGroup {
  return { id: uid('grp'), name: name.trim(), code: code.trim().toUpperCase(), createdAt: new Date().toISOString() };
}

export function createMessage(user: AppUser | null, text: string, groupId: string | null, kind: ChatMessage['kind'] = 'user'): ChatMessage {
  return {
    id: uid('msg'),
    groupId,
    userId: user?.id ?? 'system',
    userName: user?.name ?? 'SYSTEM',
    text: text.trim(),
    kind,
    createdAt: new Date().toISOString()
  };
}

export function createLog(user: AppUser | null, level: LogLevel, action: string, detail: string): LogEntry {
  return {
    id: uid('log'),
    userId: user?.id ?? 'system',
    userName: user?.name ?? 'SYSTEM',
    level,
    action,
    detail,
    createdAt: new Date().toISOString()
  };
}

export function createVoice(user: AppUser, recording: boolean, context: string): VoiceActivity {
  const now = new Date().toISOString();
  return {
    userId: user.id,
    userName: user.name,
    recording,
    startedAt: recording ? now : null,
    updatedAt: now,
    context
  };
}

export function normalizeControl(value: unknown): ControlState {
  if (!value || typeof value !== 'object') {
    return defaultControl();
  }
  const input = value as Partial<ControlState>;
  const fallback = defaultControl();
  const theme: ThemeId = input.theme === 'night' || input.theme === 'ledger' ? input.theme : 'classic';
  return {
    users: Array.isArray(input.users) ? input.users : [],
    groups: Array.isArray(input.groups) ? input.groups : [],
    messages: Array.isArray(input.messages) ? input.messages : [],
    logs: Array.isArray(input.logs) ? input.logs : [],
    voice: Array.isArray(input.voice) ? input.voice : [],
    theme,
    notice: typeof input.notice === 'string' ? input.notice : '',
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : fallback.updatedAt
  };
}

export function formatLogTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('en-IN', { hour12: false });
}

export function exportLogsText(control: ControlState): string {
  const header = 'BHASHATHA CONTROL LOG EXPORT';
  const lines = [header, `Generated: ${new Date().toLocaleString('en-IN')}`, `Records: ${control.logs.length}`, ''];
  for (const entry of control.logs) {
    lines.push(`${formatLogTime(entry.createdAt)} | ${entry.level.toUpperCase()} | ${entry.userName} | ${entry.action} | ${entry.detail}`);
  }
  lines.push('', 'VOICE STATUS', '');
  for (const item of control.voice) {
    lines.push(`${item.userName} | ${item.recording ? 'RECORDING' : 'IDLE'} | ${formatLogTime(item.updatedAt)} | ${item.context}`);
  }
  lines.push('', 'CHAT TRANSCRIPT', '');
  for (const message of control.messages) {
    lines.push(`${formatLogTime(message.createdAt)} | ${message.userName} | ${message.text}`);
  }
  return lines.join('\n');
}

export async function fetchControl(endpoint: string): Promise<ControlState | null> {
  const base = endpoint.replace(/\/+$/, '');
  const response = await fetch(`${base}/api/control`, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Control server returned ${response.status}`);
  }
  return normalizeControl(await response.json());
}

export async function pushControl(endpoint: string, control: ControlState): Promise<ControlState> {
  const base = endpoint.replace(/\/+$/, '');
  const response = await fetch(`${base}/api/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(control)
  });
  if (!response.ok) {
    throw new Error(`Control server rejected update (${response.status})`);
  }
  return normalizeControl(await response.json());
}
