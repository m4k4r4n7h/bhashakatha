interface ActionBarProps {
  onNewCase: () => void;
  onLoadSample: () => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  canAdmin: boolean;
  userName: string;
  serverLabel: string;
}

export function ActionBar({ onNewCase, onLoadSample, onOpenSettings, onOpenAdmin, canAdmin, userName, serverLabel }: ActionBarProps) {
  return (
    <header className="topbar">
      <div className="brand-mark">BK</div>
      <div className="brand-copy">
        <h1>BhashaKatha <span>भाषाकथा</span></h1>
        <p>Land memory &amp; oral account ledger</p>
      </div>
      <div className="topbar-actions">
        <span className="topbar-user mono">{userName || 'NO USER'} · {serverLabel}</span>
        <button type="button" className="btn btn-dark" onClick={onNewCase}>NEW CASE</button>
        <button type="button" className="btn btn-dark" onClick={onLoadSample}>LOAD SAMPLE</button>
        <button type="button" className="btn btn-dark" onClick={onOpenSettings}>SETTINGS</button>
        <button type="button" className="btn btn-primary" onClick={onOpenAdmin}>{canAdmin ? 'ADMIN CONSOLE' : 'MY PROFILE'}</button>
      </div>
    </header>
  );
}
