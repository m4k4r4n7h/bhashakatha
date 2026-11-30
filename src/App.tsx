import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionBar } from './components/ActionBar';
import { AdminPortal } from './components/AdminPortal';
import { BriefPanel } from './components/BriefPanel';
import { CasePanel } from './components/CasePanel';
import { ComparePanel } from './components/ComparePanel';
import { ExtractedFactsPanel } from './components/ExtractedFactsPanel';
import { SettingsDialog } from './components/SettingsDialog';
import { TabStrip } from './components/TabStrip';
import { UserProfileDialog } from './components/UserProfileDialog';
import { createSampleCase } from './data/sampleCases';
import { compareAccounts } from './lib/compare';
import {
  createGroup,
  createLog,
  createMessage,
  createUser,
  createVoice,
  defaultControl,
  exportLogsText,
  fetchControl,
  pushControl
} from './lib/control';
import { dedupeEntities, extractCaseEntities, extractRuleBased } from './lib/extract';
import { exportTextFile } from './lib/exportFile';
import { nextCaseId, uid } from './lib/id';
import { normalizePunctuation } from './lib/normalize';
import { defaultSettings, storage, type StoredState } from './lib/storage';
import { captureVoice, voiceAvailable } from './lib/voice';
import type {
  AppSettings,
  AppUser,
  CaseRecord,
  ControlState,
  LanguageTag,
  LogLevel,
  Speaker,
  TabId,
  ThemeId,
  UserRole
} from './types';

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error';
}

interface ProfileFields {
  name: string;
  role: UserRole;
  village: string;
  language: LanguageTag;
  groupId: string | null;
}

export function App() {
  const [state, setState] = useState<StoredState>({ cases: [], settings: defaultSettings(), control: defaultControl() });
  const stateRef = useRef(state);
  const [loaded, setLoaded] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('case');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<'local' | 'online' | 'offline'>('local');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const endpoint = state.settings.control.endpoint.trim();
  const currentUser = state.control.users.find((user) => user.id === state.settings.control.currentUserId) ?? null;
  const canAdmin = Boolean(currentUser && currentUser.status === 'active' && currentUser.permissions.admin);
  const canExtract = Boolean(currentUser && currentUser.status === 'active' && currentUser.permissions.extract);
  const canRecord = Boolean(currentUser && currentUser.status === 'active' && currentUser.permissions.record);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let alive = true;
    void storage.load().then((stored) => {
      if (!alive) {
        return;
      }
      stateRef.current = stored;
      setState(stored);
      setActiveCaseId(stored.cases[0]?.id ?? null);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      void storage.save(state).catch(() => setNotice('Local storage could not be updated.'));
    }
  }, [state, loaded]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.control.theme;
  }, [state.control.theme]);

  useEffect(() => {
    if (!endpoint) {
      setServerStatus('local');
      return;
    }
    let active = true;
    const poll = async () => {
      try {
        const remote = await fetchControl(endpoint);
        if (!active || !remote) {
          return;
        }
        setServerStatus('online');
        setState((current) => {
          const localTime = new Date(current.control.updatedAt).getTime();
          const remoteTime = new Date(remote.updatedAt).getTime();
          if (remoteTime > localTime && JSON.stringify(remote) !== JSON.stringify(current.control)) {
            const next = { ...current, control: remote };
            stateRef.current = next;
            return next;
          }
          return current;
        });
      } catch {
        if (active) {
          setServerStatus('offline');
        }
      }
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [endpoint]);

  useEffect(() => {
    if (!loaded || !currentUser) {
      return;
    }
    applyControl((control) => ({
      ...control,
      users: control.users.map((user) => (user.id === currentUser.id ? { ...user, lastSeen: new Date().toISOString() } : user))
    }), false);
  }, [loaded, currentUser?.id]);

  const applyControl = (mutator: (control: ControlState) => ControlState, broadcast = true) => {
    const stamp = new Date().toISOString();
    const control = { ...mutator(stateRef.current.control), updatedAt: stamp };
    // Keep the ref's control fresh for back-to-back calls in one tick, then
    // merge into the *latest* React state so pending case/entity updates
    // (which use plain setState) are never dropped.
    stateRef.current = { ...stateRef.current, control };
    setState((current) => {
      const next = { ...current, control };
      stateRef.current = next;
      return next;
    });
    if (broadcast && endpoint) {
      void pushControl(endpoint, control).then((remote) => {
        setServerStatus('online');
        setState((latest) => {
          if (latest.control.updatedAt !== stamp) {
            return latest;
          }
          const synchronized = { ...latest, control: { ...latest.control, updatedAt: remote.updatedAt } };
          stateRef.current = synchronized;
          return synchronized;
        });
      }).catch(() => setServerStatus('offline'));
    }
  };

  const logAction = (level: LogLevel, action: string, detail: string) => {
    applyControl((control) => {
      const user = control.users.find((item) => item.id === stateRef.current.settings.control.currentUserId) ?? null;
      return { ...control, logs: [createLog(user, level, action, detail), ...control.logs].slice(0, 2000) };
    });
  };

  const setVoiceStatus = (recording: boolean, context: string) => {
    applyControl((control) => {
      const user = control.users.find((item) => item.id === stateRef.current.settings.control.currentUserId);
      if (!user) {
        return control;
      }
      return { ...control, voice: [createVoice(user, recording, context), ...control.voice.filter((item) => item.userId !== user.id)].slice(0, 500) };
    });
  };

  const activeCase = useMemo(
    () => state.cases.find((item) => item.id === activeCaseId) ?? null,
    [state.cases, activeCaseId]
  );

  const rows = useMemo(
    () => compareAccounts(activeCase?.speakers ?? [], activeCase?.entities ?? []),
    [activeCase]
  );

  const updateActiveCase = (patch: Partial<CaseRecord>) => {
    if (!activeCaseId) {
      return;
    }
    setState((current) => ({
      ...current,
      cases: current.cases.map((item) =>
        item.id === activeCaseId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
      )
    }));
  };

  const updateSpeaker = (speakerId: string, patch: Partial<Speaker>) => {
    if (!activeCaseId) {
      return;
    }
    setState((current) => ({
      ...current,
      cases: current.cases.map((item) => {
        if (item.id !== activeCaseId) {
          return item;
        }
        return {
          ...item,
          updatedAt: new Date().toISOString(),
          speakers: item.speakers.map((speaker) => {
            if (speaker.id !== speakerId) {
              return speaker;
            }
            const updated = { ...speaker, ...patch };
            if (patch.rawTranscript !== undefined) {
              updated.normalizedTranscript = normalizePunctuation(patch.rawTranscript);
            }
            return updated;
          })
        };
      })
    }));
  };

  const createCase = () => {
    if (!currentUser || currentUser.status !== 'active') {
      setNotice('This account is suspended. Contact the administrator.');
      return;
    }
    const caseId = nextCaseId(state.cases.map((item) => item.caseId));
    const now = new Date().toISOString();
    const record: CaseRecord = {
      id: uid('case'),
      caseId,
      village: '',
      taluk: '',
      district: '',
      createdAt: now,
      updatedAt: now,
      speakers: [
        { id: uid('spk'), name: '', role: '', language: 'hi', rawTranscript: '', normalizedTranscript: '' }
      ],
      entities: []
    };
    setState((current) => ({ ...current, cases: [record, ...current.cases] }));
    setActiveCaseId(record.id);
    setTab('case');
    setNotice(`Created ${caseId}. Fill the case header and record the first account.`);
    logAction('info', 'CASE_CREATE', `${caseId} by ${currentUser.name}`);
  };

  const loadSample = () => {
    if (!currentUser || currentUser.status !== 'active') {
      setNotice('This account is suspended. Contact the administrator.');
      return;
    }
    const existing = new Set(state.cases.map((item) => item.caseId));
    let sequence = 4;
    while (existing.has(`BK-1998-${String(sequence).padStart(2, '0')}`)) {
      sequence += 1;
    }
    const record = createSampleCase(`BK-1998-${String(sequence).padStart(2, '0')}`);
    record.entities = dedupeEntities(record.speakers.flatMap(extractRuleBased));
    setState((current) => ({ ...current, cases: [record, ...current.cases] }));
    setActiveCaseId(record.id);
    setTab('case');
    setNotice(`Loaded ${record.caseId} with two code-switched accounts and ${record.entities.length} extracted facts.`);
    logAction('info', 'SAMPLE_LOAD', `${record.caseId} · ${record.entities.length} facts`);
  };

  const runExtraction = async (useLlm: boolean) => {
    if (!activeCase || !canExtract) {
      setNotice('Extraction is not permitted for this account.');
      return;
    }
    setBusy(useLlm ? 'extract:llm' : 'extract:rule');
    setNotice(useLlm ? 'Contacting the configured LLM endpoint…' : 'Running the offline land-memory parser…');
    try {
      const entities = await extractCaseEntities(activeCase.speakers, useLlm, state.settings.llm);
      updateActiveCase({ entities });
      setNotice(`${entities.length} fact record(s) extracted with exact quote anchors.`);
      logAction('info', 'EXTRACT', `${activeCase.caseId} · ${useLlm ? 'LLM' : 'RULE'} · ${entities.length} facts`);
      setTab('facts');
    } catch (error) {
      const fallback = dedupeEntities(activeCase.speakers.flatMap(extractRuleBased));
      updateActiveCase({ entities: fallback });
      setNotice(`LLM failed (${messageFrom(error)}). Offline parser extracted ${fallback.length} fact record(s).`);
      logAction('error', 'EXTRACT_FALLBACK', `${activeCase.caseId} · ${messageFrom(error)}`);
      setTab('facts');
    } finally {
      setBusy(null);
    }
  };

  const handleVoice = async (speaker: Speaker) => {
    if (!canRecord) {
      setNotice('Voice recording is not permitted for this account.');
      return;
    }
    const context = `${activeCase?.caseId ?? 'NO CASE'} / ${speaker.name || 'Speaker'}`;
    setBusy(`voice:${speaker.id}`);
    setNotice(`Listening for ${speaker.name || 'this speaker'}…`);
    setVoiceStatus(true, context);
    logAction('info', 'VOICE_START', context);
    try {
      const transcript = await captureVoice(speaker.language);
      if (!transcript.trim()) {
        setNotice('No speech was captured. Try again or type directly.');
        logAction('warn', 'VOICE_EMPTY', context);
        return;
      }
      const prefix = speaker.rawTranscript.trim() ? `${speaker.rawTranscript.trim()} ` : '';
      updateSpeaker(speaker.id, { rawTranscript: `${prefix}${transcript.trim()}` });
      setNotice('Voice transcript appended. Raw wording preserved verbatim.');
      logAction('info', 'VOICE_CAPTURED', `${context} · ${transcript.trim().length} chars`);
    } catch (error) {
      setNotice(`Voice capture failed: ${messageFrom(error)}`);
      logAction('error', 'VOICE_ERROR', `${context} · ${messageFrom(error)}`);
    } finally {
      setVoiceStatus(false, context);
      setBusy(null);
    }
  };

  const saveSettings = (settings: AppSettings) => {
    setState((current) => ({ ...current, settings }));
    setSettingsOpen(false);
    setNotice('Extraction and control settings saved on this device.');
    logAction('info', 'SETTINGS_SAVE', `Control endpoint: ${settings.control.endpoint || 'local only'}`);
  };

  const saveProfile = (fields: ProfileFields) => {
    if (!currentUser) {
      const user = createUser(fields.name, fields.role, fields.village, fields.language, fields.groupId, state.control.users.length === 0);
      applyControl((control) => ({
        ...control,
        users: [...control.users, user],
        logs: [createLog(user, 'info', 'USER_ENROLL', `${user.name} · ${user.role}`), ...control.logs].slice(0, 2000)
      }));
      setState((latest) => ({
        ...latest,
        settings: { ...latest.settings, control: { ...latest.settings.control, currentUserId: user.id } }
      }));
      setNotice(`${user.name} enrolled. Profile attached to all future activity.`);
    } else {
      applyControl((control) => ({
        ...control,
        users: control.users.map((user) => (user.id === currentUser.id ? { ...user, ...fields } : user))
      }));
      setNotice('Profile updated.');
    }
    setProfileOpen(false);
  };

  const adminActions = {
    onClose: () => setAdminOpen(false),
    onSetTheme: (theme: ThemeId) => {
      applyControl((control) => ({ ...control, theme }));
      logAction('info', 'THEME_CHANGE', theme);
    },
    onSetNotice: (value: string) => applyControl((control) => ({ ...control, notice: value })),
    onAddUser: (name: string, role: UserRole, village: string, groupId: string | null) => {
      const user = createUser(name, role, village, currentUser?.language ?? 'hi', groupId, state.control.users.length === 0);
      applyControl((control) => ({
        ...control,
        users: [...control.users, user],
        logs: [createLog(currentUser, 'info', 'USER_ADD', `${user.name} · ${user.role}`), ...control.logs].slice(0, 2000)
      }));
    },
    onUpdateUser: (id: string, patch: Partial<AppUser>) => {
      applyControl((control) => ({
        ...control,
        users: control.users.map((user) => (user.id === id ? { ...user, ...patch } : user))
      }));
      const significant = Object.keys(patch).some((key) => key !== 'name' && key !== 'village');
      if (significant) {
        logAction('warn', 'USER_UPDATE', `${id} · ${Object.keys(patch).join(',')}`);
      }
    },
    onDeleteUser: (id: string) => {
      applyControl((control) => ({
        ...control,
        users: control.users.filter((user) => user.id !== id),
        voice: control.voice.filter((item) => item.userId !== id),
        logs: [createLog(currentUser, 'warn', 'USER_DELETE', id), ...control.logs].slice(0, 2000)
      }));
    },
    onCreateGroup: (name: string, code: string) => {
      const group = createGroup(name, code);
      applyControl((control) => ({
        ...control,
        groups: [...control.groups, group],
        logs: [createLog(currentUser, 'info', 'GROUP_CREATE', `${group.name} · ${group.code}`), ...control.logs].slice(0, 2000)
      }));
    },
    onDeleteGroup: (id: string) => {
      applyControl((control) => ({
        ...control,
        groups: control.groups.filter((group) => group.id !== id),
        users: control.users.map((user) => (user.groupId === id ? { ...user, groupId: null } : user)),
        logs: [createLog(currentUser, 'warn', 'GROUP_DELETE', id), ...control.logs].slice(0, 2000)
      }));
    },
    onSendMessage: (text: string, groupId: string | null) => {
      const message = createMessage(currentUser, text, groupId);
      applyControl((control) => ({
        ...control,
        messages: [...control.messages, message].slice(-1000),
        logs: [createLog(currentUser, 'info', 'CHAT_SEND', `${groupId ?? 'ALL'} · ${text}`), ...control.logs].slice(0, 2000)
      }));
    },
    onBroadcast: (text: string) => {
      const message = createMessage(null, text, null, 'system');
      applyControl((control) => ({
        ...control,
        messages: [...control.messages, message].slice(-1000),
        logs: [createLog(currentUser, 'warn', 'BROADCAST', text), ...control.logs].slice(0, 2000)
      }));
    },
    onStopAllVoice: () => {
      applyControl((control) => ({
        ...control,
        voice: control.voice.map((item) => ({ ...item, recording: false, startedAt: null, updatedAt: new Date().toISOString() })),
        logs: [createLog(currentUser, 'warn', 'VOICE_STOP_ALL', 'Administrator stopped all recording sessions'), ...control.logs].slice(0, 2000)
      }));
    },
    onClearLogs: () => {
      applyControl((control) => ({
        ...control,
        logs: [createLog(currentUser, 'warn', 'LOG_CLEAR', 'Log archive cleared by administrator')]
      }));
    },
    onExportLogs: () => {
      void exportTextFile(`bhashakatha-logs-${Date.now()}.txt`, exportLogsText(state.control)).catch(() => setNotice('Log export was cancelled.'));
    },
    onExportAll: () => {
      const payload = JSON.stringify({ control: state.control, cases: state.cases }, null, 2);
      void exportTextFile(`bhashakatha-control-${Date.now()}.json`, payload, 'application/json;charset=utf-8').catch(() => setNotice('Control export was cancelled.'));
    },
    onSyncNow: () => {
      if (!endpoint) {
        setNotice('No control server configured. Running in local-only mode.');
        return;
      }
      void pushControl(endpoint, state.control).then(() => {
        setServerStatus('online');
        setNotice('Control state synchronized.');
      }).catch(() => {
        setServerStatus('offline');
        setNotice('Control server unreachable.');
      });
    },
    onResetControl: () => {
      if (!window.confirm('Reset all users, groups, chat, logs and voice status? Cases stay on this device.')) {
        return;
      }
      const fresh = defaultControl();
      if (currentUser) {
        const admin = createUser(currentUser.name, 'admin', currentUser.village, currentUser.language, null, true);
        admin.id = currentUser.id;
        fresh.users = [admin];
        fresh.theme = state.control.theme;
      }
      applyControl(() => fresh);
      setNotice('Control data reset. Current operator retained as administrator.');
    }
  };

  return (
    <div className="app-shell">
      <div className="app-chrome">
        <ActionBar
          onNewCase={createCase}
          onLoadSample={loadSample}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenAdmin={() => (canAdmin ? setAdminOpen(true) : setProfileOpen(true))}
          canAdmin={canAdmin}
          userName={currentUser?.name ?? 'UNREGISTERED'}
          serverLabel={serverStatus === 'local' ? 'LOCAL' : serverStatus.toUpperCase()}
        />
        <TabStrip active={tab} onChange={setTab} />
        {state.control.notice ? <div className="notice">{state.control.notice}</div> : null}
        <main className="main-content">
          {tab === 'case' ? (
            <CasePanel
              cases={state.cases}
              caseRecord={activeCase}
              busy={busy}
              notice={notice}
              voiceSupported={voiceAvailable() && canRecord}
              extractionAllowed={canExtract}
              llmConfigured={Boolean(state.settings.llm.apiKey.trim() && state.settings.llm.endpoint.trim() && state.settings.llm.model.trim())}
              onSelectCase={setActiveCaseId}
              onCreateCase={createCase}
              onLoadSample={loadSample}
              onUpdateCase={updateActiveCase}
              onAddSpeaker={() => {
                if (!activeCase) {
                  return;
                }
                updateActiveCase({
                  speakers: [
                    ...activeCase.speakers,
                    { id: uid('spk'), name: '', role: '', language: 'hi', rawTranscript: '', normalizedTranscript: '' }
                  ]
                });
              }}
              onRemoveSpeaker={(id) => {
                if (!activeCase) {
                  return;
                }
                updateActiveCase({
                  speakers: activeCase.speakers.filter((speaker) => speaker.id !== id),
                  entities: activeCase.entities.filter((entity) => entity.speakerId !== id)
                });
              }}
              onUpdateSpeaker={updateSpeaker}
              onVoice={(speaker) => void handleVoice(speaker)}
              onExtract={(useLlm) => void runExtraction(useLlm)}
            />
          ) : null}
          {tab === 'facts' ? (
            <ExtractedFactsPanel
              caseRecord={activeCase}
              onDeleteEntity={(id) => {
                if (!activeCase) {
                  return;
                }
                updateActiveCase({ entities: activeCase.entities.filter((entity) => entity.id !== id) });
              }}
              onClearEntities={() => updateActiveCase({ entities: [] })}
              onGoToCase={() => setTab('case')}
            />
          ) : null}
          {tab === 'compare' ? (
            <ComparePanel caseRecord={activeCase} rows={rows} onGoToFacts={() => setTab('facts')} />
          ) : null}
          {tab === 'brief' ? <BriefPanel caseRecord={activeCase} rows={rows} /> : null}
        </main>
        <footer className="status-strip mono">
          USER: {currentUser?.name ?? 'NONE'} · SERVER: {serverStatus.toUpperCase()} · THEME: {state.control.theme.toUpperCase()} · VOICE: {voiceAvailable() && canRecord ? 'READY' : 'BLOCKED'} · STORE: WEB INDEXEDDB / ANDROID PREFERENCES · BK/LEDGER v1.1
        </footer>
      </div>

      {settingsOpen ? (
        <div className="no-print">
          <SettingsDialog settings={state.settings} onClose={() => setSettingsOpen(false)} onSave={saveSettings} />
        </div>
      ) : null}

      {loaded && !currentUser ? (
        <UserProfileDialog
          user={null}
          groups={state.control.groups}
          isFirstUser={state.control.users.length === 0}
          canClose={false}
          onClose={() => undefined}
          onSave={saveProfile}
        />
      ) : null}

      {loaded && currentUser && currentUser.status === 'suspended' ? (
        <div className="dialog-backdrop">
          <section className="dialog" role="alertdialog" aria-modal="true" aria-label="Account suspended">
            <div className="dialog-title"><strong>ACCOUNT SUSPENDED</strong></div>
            <div className="dialog-body">
              <p className="helper">An administrator has suspended this identity. Case, voice, chat and extraction actions are blocked.</p>
              <p className="helper mono">USER: {currentUser.name} · DEVICE: {currentUser.deviceId}</p>
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn btn-primary" onClick={() => setProfileOpen(true)}>SWITCH / EDIT PROFILE</button>
            </div>
          </section>
        </div>
      ) : null}

      {profileOpen && currentUser ? (
        <UserProfileDialog
          user={currentUser}
          groups={state.control.groups}
          isFirstUser={false}
          canClose={true}
          onClose={() => setProfileOpen(false)}
          onSave={saveProfile}
        />
      ) : null}

      {adminOpen && currentUser && canAdmin ? (
        <AdminPortal
          control={state.control}
          currentUser={currentUser}
          serverStatus={serverStatus}
          {...adminActions}
        />
      ) : null}
    </div>
  );
}
