import { useState } from 'react';
import type { AppSettings, LlmProvider } from '../types';

interface SettingsDialogProps {
  settings: AppSettings;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
}

export function SettingsDialog({ settings, onClose, onSave }: SettingsDialogProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);

  const update = (patch: Partial<AppSettings['llm']>) => {
    setDraft((current) => ({ ...current, llm: { ...current.llm, ...patch } }));
  };

  const updateControl = (patch: Partial<AppSettings['control']>) => {
    setDraft((current) => ({ ...current, control: { ...current.control, ...patch } }));
  };

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label="Extraction settings" onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-title">
          <strong>EXTRACTION ENGINE SETTINGS</strong>
          <button type="button" className="btn btn-small" onClick={onClose}>CLOSE</button>
        </div>
        <div className="dialog-body">
          <p className="helper">The deterministic parser always works offline. Add credentials only if you want live structured JSON extraction.</p>
          <label className="field">
            <span>Provider</span>
            <select value={draft.llm.provider} onChange={(event) => update({ provider: event.currentTarget.value as LlmProvider })}>
              <option value="openai">OpenAI-compatible chat completions</option>
              <option value="gemini">Gemini generateContent</option>
            </select>
          </label>
          <label className="field">
            <span>Endpoint base URL</span>
            <input type="text" value={draft.llm.endpoint} onChange={(event) => update({ endpoint: event.currentTarget.value })} />
          </label>
          <label className="field">
            <span>Model</span>
            <input type="text" value={draft.llm.model} onChange={(event) => update({ model: event.currentTarget.value })} />
          </label>
          <label className="field">
            <span>API key</span>
            <input type="password" value={draft.llm.apiKey} onChange={(event) => update({ apiKey: event.currentTarget.value })} />
          </label>
          <p className="helper mono">Stored locally on this device. Never shared by the app.</p>
          <div className="section-rule">
            <span>CONTROL SERVER</span>
          </div>
          <p className="helper">Leave blank for single-device mode. Point every install at the same server URL to manage all users from one admin console.</p>
          <label className="field">
            <span>Control endpoint</span>
            <input type="text" value={draft.control.endpoint} onChange={(event) => updateControl({ endpoint: event.currentTarget.value })} />
          </label>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>CANCEL</button>
          <button type="button" className="btn btn-primary" onClick={() => onSave(draft)}>SAVE SETTINGS</button>
        </div>
      </section>
    </div>
  );
}
