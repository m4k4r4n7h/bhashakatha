export type TabId = 'case' | 'facts' | 'compare' | 'brief';

export type LanguageTag = 'hi' | 'kn' | 'hinglish' | 'en';

export type EntityCategory = 'person' | 'kinship' | 'year' | 'landmark' | 'landShare' | 'waterClaim' | 'event';

export type EntitySource = 'rule' | 'llm';

export interface Speaker {
  id: string;
  name: string;
  role: string;
  language: LanguageTag;
  rawTranscript: string;
  normalizedTranscript: string;
}

export interface ExtractedEntity {
  id: string;
  speakerId: string;
  category: EntityCategory;
  label: string;
  value: string;
  quote: string;
  normalizedQuote: string;
  start: number;
  end: number;
  source: EntitySource;
}

export interface CaseRecord {
  id: string;
  caseId: string;
  village: string;
  taluk: string;
  district: string;
  createdAt: string;
  updatedAt: string;
  speakers: Speaker[];
  entities: ExtractedEntity[];
}

export type LlmProvider = 'openai' | 'gemini';

export interface LlmConfig {
  provider: LlmProvider;
  endpoint: string;
  model: string;
  apiKey: string;
}

export interface ControlConfig {
  endpoint: string;
  currentUserId: string;
}

export interface AppSettings {
  llm: LlmConfig;
  control: ControlConfig;
}

export type ThemeId = 'classic' | 'night' | 'ledger';
export type UserStatus = 'active' | 'suspended';
export type UserRole = 'admin' | 'field' | 'observer';

export interface UserPermissions {
  record: boolean;
  chat: boolean;
  extract: boolean;
  admin: boolean;
}

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  village: string;
  language: LanguageTag;
  groupId: string | null;
  status: UserStatus;
  permissions: UserPermissions;
  deviceId: string;
  createdAt: string;
  lastSeen: string;
}

export interface UserGroup {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  groupId: string | null;
  userId: string;
  userName: string;
  text: string;
  kind: 'user' | 'system';
  createdAt: string;
}

export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEntry {
  id: string;
  userId: string;
  userName: string;
  level: LogLevel;
  action: string;
  detail: string;
  createdAt: string;
}

export interface VoiceActivity {
  userId: string;
  userName: string;
  recording: boolean;
  startedAt: string | null;
  updatedAt: string;
  context: string;
}

export interface ControlState {
  users: AppUser[];
  groups: UserGroup[];
  messages: ChatMessage[];
  logs: LogEntry[];
  voice: VoiceActivity[];
  theme: ThemeId;
  notice: string;
  updatedAt: string;
}

export type ComparisonStatus = 'ALIGNED' | 'DISCREPANCY' | 'NEEDS_CLARIFICATION';

export interface ComparisonSide {
  speakerName: string;
  value: string;
  quote: string;
}

export interface ComparisonRow {
  key: string;
  title: string;
  status: ComparisonStatus;
  summary: string;
  speakerA: ComparisonSide;
  speakerB: ComparisonSide;
}

export interface TimelineEntry {
  label: string;
  value: string;
  speakerName: string;
  quote: string;
}
