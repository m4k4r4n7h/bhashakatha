import type { TabId } from '../types';

interface TabStripProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

const tabs: Array<{ id: TabId; label: string }> = [
  { id: 'case', label: '1. CASE & VOICE' },
  { id: 'facts', label: '2. EXTRACTED FACTS' },
  { id: 'compare', label: '3. COMPARE ACCOUNTS' },
  { id: 'brief', label: '4. BILINGUAL BRIEF' }
];

export function TabStrip({ active, onChange }: TabStripProps) {
  return (
    <nav className="tabstrip" aria-label="Application sections">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`tab-button${active === tab.id ? ' is-active' : ''}`}
          aria-current={active === tab.id ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
