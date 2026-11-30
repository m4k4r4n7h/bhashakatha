import { useState } from 'react';
import type { AppUser, ControlState, LogLevel, ThemeId, UserRole } from '../types';
import { formatLogTime } from '../lib/control';

type AdminSection = 'overview' | 'users' | 'groups' | 'chat' | 'voice' | 'logs';

interface AdminPortalProps {
  control: ControlState;
  currentUser: AppUser;
  serverStatus: 'local' | 'online' | 'offline';
  onClose: () => void;
  onSetTheme: (theme: ThemeId) => void;
  onSetNotice: (notice: string) => void;
  onAddUser: (name: string, role: UserRole, village: string, groupId: string | null) => void;
  onUpdateUser: (id: string, patch: Partial<AppUser>) => void;
  onDeleteUser: (id: string) => void;
  onCreateGroup: (name: string, code: string) => void;
  onDeleteGroup: (id: string) => void;
  onSendMessage: (text: string, groupId: string | null) => void;
  onBroadcast: (text: string) => void;
  onStopAllVoice: () => void;
  onClearLogs: () => void;
  onExportLogs: () => void;
  onExportAll: () => void;
  onSyncNow: () => void;
  onResetControl: () => void;
}

const sections: Array<{ id: AdminSection; label: string }> = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'users', label: 'USER REGISTRY' },
  { id: 'groups', label: 'GROUPS' },
  { id: 'chat', label: 'CHAT ROOM' },
  { id: 'voice', label: 'VOICE STATUS' },
  { id: 'logs', label: 'APPLICATION LOGS' }
];

const themes: Array<{ value: ThemeId; label: string }> = [
  { value: 'classic', label: 'Gingerbread Classic' },
  { value: 'night', label: 'Night Shift' },
  { value: 'ledger', label: 'High-Contrast Ledger' }
];

function recordingFor(control: ControlState, userId: string) {
  return control.voice.find((item) => item.userId === userId);
}

function durationSince(value: string | null): string {
  if (!value) {
    return '—';
  }
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function AdminPortal(props: AdminPortalProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('field');
  const [newVillage, setNewVillage] = useState('');
  const [newGroup, setNewGroup] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupCode, setGroupCode] = useState('');
  const [channel, setChannel] = useState('');
  const [message, setMessage] = useState('');
  const [broadcast, setBroadcast] = useState('');
  const [logLevel, setLogLevel] = useState<LogLevel | 'all'>('all');
  const [logQuery, setLogQuery] = useState('');
  const { control, currentUser } = props;

  const recordingCount = control.voice.filter((item) => item.recording).length;
  const activeUsers = control.users.filter((user) => user.status === 'active').length;
  const filteredLogs = control.logs.filter((entry) =>
    (logLevel === 'all' || entry.level === logLevel) &&
    (!logQuery || `${entry.userName} ${entry.action} ${entry.detail}`.toLowerCase().includes(logQuery.toLowerCase()))
  );
  const channelMessages = control.messages.filter((item) =>
    channel ? item.groupId === channel : item.groupId === null
  );

  const sendMessage = () => {
    if (!message.trim() || !currentUser.permissions.chat) {
      return;
    }
    props.onSendMessage(message, channel || null);
    setMessage('');
  };

  return (
    <div className="admin-overlay">
      <div className="admin-shell">
        <header className="admin-header">
          <div className="brand-mark">AC</div>
          <div>
            <h1>ADMIN CONTROL CONSOLE</h1>
            <p>BHASHATHA FIELD OPERATIONS · LOCAL-FIRST COMMAND SURFACE</p>
          </div>
          <div className="admin-header-right">
            <span className="mono">OPERATOR: {currentUser.name.toUpperCase()}</span>
            <button type="button" className="btn btn-primary" onClick={props.onClose}>RETURN TO FIELD APP</button>
          </div>
        </header>

        <div className="admin-body">
          <nav className="admin-nav">
            {sections.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-item${section === item.id ? ' is-active' : ''}`}
                onClick={() => setSection(item.id)}
              >
                {item.label}
              </button>
            ))}
            <div className="admin-nav-status mono">
              SERVER: {props.serverStatus.toUpperCase()}<br />
              USERS: {control.users.length}<br />
              LOGS: {control.logs.length}<br />
              RECORDING: {recordingCount}
            </div>
          </nav>

          <main className="admin-main">
            {section === 'overview' ? (
              <section className="admin-section">
                <h2>SYSTEM OVERVIEW</h2>
                <div className="admin-cards">
                  <div className="admin-card"><span>ENROLLED USERS</span><strong>{control.users.length}</strong><small>{activeUsers} active</small></div>
                  <div className="admin-card"><span>GROUPS</span><strong>{control.groups.length}</strong><small>field units</small></div>
                  <div className="admin-card"><span>LOG ENTRIES</span><strong>{control.logs.length}</strong><small>full audit trail</small></div>
                  <div className="admin-card"><span>VOICE SESSIONS</span><strong>{recordingCount}</strong><small>recording now</small></div>
                </div>

                <div className="admin-grid-two">
                  <fieldset className="ledger-fieldset">
                    <legend>DISPLAY THEME</legend>
                    <label className="field">
                      <span>Active theme</span>
                      <select value={control.theme} onChange={(event) => props.onSetTheme(event.currentTarget.value as ThemeId)}>
                        {themes.map((theme) => <option key={theme.value} value={theme.value}>{theme.label}</option>)}
                      </select>
                    </label>
                    <p className="helper">Theme is pushed to every connected install through the control server.</p>
                  </fieldset>
                  <fieldset className="ledger-fieldset">
                    <legend>GLOBAL NOTICE</legend>
                    <label className="field">
                      <span>Notice shown in field app</span>
                      <input value={control.notice} onChange={(event) => props.onSetNotice(event.currentTarget.value)} />
                    </label>
                    <p className="helper mono">{props.serverStatus === 'online' ? 'SYNC ACTIVE' : 'LOCAL MODE — CONNECT A CONTROL SERVER TO BROADCAST'}</p>
                  </fieldset>
                </div>

                <div className="admin-grid-two">
                  <fieldset className="ledger-fieldset">
                    <legend>LIVE VOICE BOARD</legend>
                    {recordingCount === 0 ? <p className="helper">No user is recording voice right now.</p> : (
                      <table className="ledger-table">
                        <tbody>
                          {control.voice.filter((item) => item.recording).map((item) => (
                            <tr key={item.userId}>
                              <td><span className="badge badge-red">REC</span></td>
                              <td>{item.userName}</td>
                              <td className="mono">{durationSince(item.startedAt)}</td>
                              <td>{item.context}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    <button type="button" className="btn btn-small btn-danger" onClick={props.onStopAllVoice}>STOP ALL RECORDING</button>
                  </fieldset>
                  <fieldset className="ledger-fieldset">
                    <legend>CONTROL ACTIONS</legend>
                    <div className="admin-action-list">
                      <button type="button" className="btn" onClick={props.onSyncNow}>SYNC NOW</button>
                      <button type="button" className="btn" onClick={props.onExportLogs}>EXPORT LOGS</button>
                      <button type="button" className="btn" onClick={props.onExportAll}>EXPORT ALL CONTROL DATA</button>
                      <button type="button" className="btn btn-danger" onClick={props.onResetControl}>RESET CONTROL DATA</button>
                    </div>
                  </fieldset>
                </div>
              </section>
            ) : null}

            {section === 'users' ? (
              <section className="admin-section">
                <h2>USER REGISTRY</h2>
                <fieldset className="ledger-fieldset">
                  <legend>ENROLL NEW USER</legend>
                  <div className="admin-form-row">
                    <label className="field"><span>Name</span><input value={newName} onChange={(event) => setNewName(event.currentTarget.value)} /></label>
                    <label className="field"><span>Role</span><select value={newRole} onChange={(event) => setNewRole(event.currentTarget.value as UserRole)}><option value="admin">Administrator</option><option value="field">Field recorder</option><option value="observer">Observer</option></select></label>
                    <label className="field"><span>Village</span><input value={newVillage} onChange={(event) => setNewVillage(event.currentTarget.value)} /></label>
                    <label className="field"><span>Group</span><select value={newGroup} onChange={(event) => setNewGroup(event.currentTarget.value)}><option value="">Ungrouped</option>{control.groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
                    <button type="button" className="btn btn-primary" disabled={!newName.trim()} onClick={() => { props.onAddUser(newName, newRole, newVillage, newGroup || null); setNewName(''); setNewVillage(''); }}>ADD USER</button>
                  </div>
                </fieldset>
                <div className="table-scroll">
                  <table className="ledger-table admin-users-table">
                    <thead>
                      <tr><th>Name</th><th>Role</th><th>Group</th><th>Status</th><th>Voice</th><th>Last seen</th><th>Record</th><th>Chat</th><th>Extract</th><th>Admin</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {control.users.map((user) => {
                        const voice = recordingFor(control, user.id);
                        return (
                          <tr key={user.id}>
                            <td><input value={user.name} onChange={(event) => props.onUpdateUser(user.id, { name: event.currentTarget.value })} /></td>
                            <td><select value={user.role} onChange={(event) => props.onUpdateUser(user.id, { role: event.currentTarget.value as UserRole })}><option value="admin">admin</option><option value="field">field</option><option value="observer">observer</option></select></td>
                            <td><select value={user.groupId ?? ''} onChange={(event) => props.onUpdateUser(user.id, { groupId: event.currentTarget.value || null })}><option value="">—</option>{control.groups.map((group) => <option key={group.id} value={group.id}>{group.code}</option>)}</select></td>
                            <td><select value={user.status} onChange={(event) => props.onUpdateUser(user.id, { status: event.currentTarget.value as AppUser['status'] })}><option value="active">active</option><option value="suspended">suspended</option></select></td>
                            <td>{voice?.recording ? <span className="badge badge-red">REC {durationSince(voice.startedAt)}</span> : <span className="badge badge-green">IDLE</span>}</td>
                            <td className="mono">{formatLogTime(user.lastSeen)}</td>
                            <td><input type="checkbox" checked={user.permissions.record} onChange={(event) => props.onUpdateUser(user.id, { permissions: { ...user.permissions, record: event.currentTarget.checked } })} /></td>
                            <td><input type="checkbox" checked={user.permissions.chat} onChange={(event) => props.onUpdateUser(user.id, { permissions: { ...user.permissions, chat: event.currentTarget.checked } })} /></td>
                            <td><input type="checkbox" checked={user.permissions.extract} onChange={(event) => props.onUpdateUser(user.id, { permissions: { ...user.permissions, extract: event.currentTarget.checked } })} /></td>
                            <td><input type="checkbox" checked={user.permissions.admin} onChange={(event) => props.onUpdateUser(user.id, { permissions: { ...user.permissions, admin: event.currentTarget.checked } })} /></td>
                            <td><button type="button" className="btn btn-small btn-danger" disabled={user.id === currentUser.id} onClick={() => props.onDeleteUser(user.id)}>DELETE</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {section === 'groups' ? (
              <section className="admin-section">
                <h2>GROUPS</h2>
                <fieldset className="ledger-fieldset">
                  <legend>CREATE GROUP</legend>
                  <div className="admin-form-row">
                    <label className="field"><span>Group name</span><input value={groupName} onChange={(event) => setGroupName(event.currentTarget.value)} /></label>
                    <label className="field"><span>Short code</span><input value={groupCode} onChange={(event) => setGroupCode(event.currentTarget.value)} /></label>
                    <button type="button" className="btn btn-primary" disabled={!groupName.trim()} onClick={() => { props.onCreateGroup(groupName, groupCode || groupName.slice(0, 4)); setGroupName(''); setGroupCode(''); }}>CREATE GROUP</button>
                  </div>
                </fieldset>
                <div className="table-scroll">
                  <table className="ledger-table">
                    <thead><tr><th>Group</th><th>Code</th><th>Members</th><th>Created</th><th>Action</th></tr></thead>
                    <tbody>
                      {control.groups.map((group) => (
                        <tr key={group.id}>
                          <td>{group.name}</td>
                          <td className="mono">{group.code}</td>
                          <td>{control.users.filter((user) => user.groupId === group.id).length}</td>
                          <td className="mono">{formatLogTime(group.createdAt)}</td>
                          <td><button type="button" className="btn btn-small btn-danger" onClick={() => props.onDeleteGroup(group.id)}>DELETE</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {section === 'chat' ? (
              <section className="admin-section">
                <h2>CHAT ROOM</h2>
                <div className="admin-grid-two">
                  <fieldset className="ledger-fieldset">
                    <legend>MESSAGE CHANNEL</legend>
                    <label className="field">
                      <span>Channel</span>
                      <select value={channel} onChange={(event) => setChannel(event.currentTarget.value)}>
                        <option value="">ALL USERS</option>
                        {control.groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                      </select>
                    </label>
                    <label className="field">
                      <span>Message</span>
                      <input value={message} disabled={!currentUser.permissions.chat} onChange={(event) => setMessage(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendMessage(); }} />
                    </label>
                    <button type="button" className="btn btn-primary" disabled={!message.trim() || !currentUser.permissions.chat} onClick={sendMessage}>SEND MESSAGE</button>
                  </fieldset>
                  <fieldset className="ledger-fieldset">
                    <legend>SYSTEM BROADCAST</legend>
                    <label className="field">
                      <span>Broadcast text</span>
                      <input value={broadcast} onChange={(event) => setBroadcast(event.currentTarget.value)} />
                    </label>
                    <button type="button" className="btn" disabled={!broadcast.trim()} onClick={() => { props.onBroadcast(broadcast); setBroadcast(''); }}>SEND TO ALL USERS</button>
                  </fieldset>
                </div>
                <div className="chat-log">
                  {channelMessages.length === 0 ? <p className="helper">No messages on this channel.</p> : channelMessages.map((item) => (
                    <div key={item.id} className={`chat-line${item.kind === 'system' ? ' is-system' : ''}`}>
                      <span className="mono">[{formatLogTime(item.createdAt)}]</span>
                      <strong>{item.userName}</strong>
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {section === 'voice' ? (
              <section className="admin-section">
                <h2>VOICE STATUS BOARD</h2>
                <div className="admin-grid-two">
                  <fieldset className="ledger-fieldset">
                    <legend>LIVE MONITOR</legend>
                    <p className="helper">Recording state is written on every voice start and stop. Connected installs refresh within five seconds.</p>
                    <button type="button" className="btn btn-danger" onClick={props.onStopAllVoice}>STOP ALL RECORDING</button>
                  </fieldset>
                  <fieldset className="ledger-fieldset">
                    <legend>LEGEND</legend>
                    <span className="badge badge-red">REC</span> <span className="helper">microphone active</span>
                    <span className="badge badge-green">IDLE</span> <span className="helper">no active capture</span>
                    <span className="badge badge-amber">UNKNOWN</span> <span className="helper">no recent status</span>
                  </fieldset>
                </div>
                <div className="table-scroll">
                  <table className="ledger-table">
                    <thead><tr><th>User</th><th>State</th><th>Started</th><th>Duration</th><th>Context</th><th>Last update</th></tr></thead>
                    <tbody>
                      {control.users.map((user) => {
                        const voice = recordingFor(control, user.id);
                        return (
                          <tr key={user.id}>
                            <td>{user.name}</td>
                            <td>{voice?.recording ? <span className="badge badge-red">REC</span> : voice ? <span className="badge badge-green">IDLE</span> : <span className="badge badge-amber">UNKNOWN</span>}</td>
                            <td className="mono">{voice?.startedAt ? formatLogTime(voice.startedAt) : '—'}</td>
                            <td className="mono">{durationSince(voice?.startedAt ?? null)}</td>
                            <td>{voice?.context ?? '—'}</td>
                            <td className="mono">{voice ? formatLogTime(voice.updatedAt) : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {section === 'logs' ? (
              <section className="admin-section">
                <h2>APPLICATION LOGS</h2>
                <div className="filter-bar">
                  <label className="field inline"><span>Level</span><select value={logLevel} onChange={(event) => setLogLevel(event.currentTarget.value as LogLevel | 'all')}><option value="all">All levels</option><option value="info">Info</option><option value="warn">Warning</option><option value="error">Error</option></select></label>
                  <label className="field inline"><span>Search</span><input value={logQuery} onChange={(event) => setLogQuery(event.currentTarget.value)} /></label>
                  <button type="button" className="btn" onClick={props.onExportLogs}>EXPORT TXT</button>
                  <button type="button" className="btn btn-danger" onClick={props.onClearLogs}>CLEAR LOGS</button>
                </div>
                <div className="table-scroll">
                  <table className="ledger-table log-table">
                    <thead><tr><th>Timestamp</th><th>Level</th><th>User</th><th>Action</th><th>Detail</th></tr></thead>
                    <tbody>
                      {filteredLogs.map((entry) => (
                        <tr key={entry.id}>
                          <td className="mono">{formatLogTime(entry.createdAt)}</td>
                          <td><span className={`badge ${entry.level === 'error' ? 'badge-red' : entry.level === 'warn' ? 'badge-amber' : 'badge-green'}`}>{entry.level.toUpperCase()}</span></td>
                          <td>{entry.userName}</td>
                          <td>{entry.action}</td>
                          <td className="mono">{entry.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
