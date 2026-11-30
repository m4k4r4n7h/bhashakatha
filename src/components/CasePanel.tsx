import type { CaseRecord, LanguageTag, Speaker } from '../types';

interface CasePanelProps {
  cases: CaseRecord[];
  caseRecord: CaseRecord | null;
  busy: string | null;
  notice: string;
  voiceSupported: boolean;
  extractionAllowed: boolean;
  llmConfigured: boolean;
  onSelectCase: (id: string) => void;
  onCreateCase: () => void;
  onLoadSample: () => void;
  onUpdateCase: (patch: Partial<CaseRecord>) => void;
  onAddSpeaker: () => void;
  onRemoveSpeaker: (id: string) => void;
  onUpdateSpeaker: (id: string, patch: Partial<Speaker>) => void;
  onVoice: (speaker: Speaker) => void;
  onExtract: (useLlm: boolean) => void;
}

const languages: Array<{ value: LanguageTag; label: string }> = [
  { value: 'hi', label: 'Hindi / हिन्दी' },
  { value: 'kn', label: 'Kannada / ಕನ್ನಡ' },
  { value: 'hinglish', label: 'Hinglish / code-switched' },
  { value: 'en', label: 'English' }
];

export function CasePanel(props: CasePanelProps) {
  const { caseRecord } = props;

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>CASE REGISTRY &amp; VOICE CAPTURE</h2>
          <p className="helper">Natural, unscripted accounts. Keep the raw words exactly as spoken.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn" onClick={props.onCreateCase}>CREATE NEW CASE</button>
          <button type="button" className="btn" onClick={props.onLoadSample}>LOAD SAMPLE RURAL DISPUTE</button>
        </div>
      </div>

      {props.notice ? <div className={`notice${props.busy ? ' notice-busy' : ''}`}>{props.notice}</div> : null}

      <div className="case-layout">
        <aside className="case-list">
          <h3>REGISTERED CASES <span className="mono">[{props.cases.length}]</span></h3>
          {props.cases.length === 0 ? (
            <p className="helper">No case yet. Create one or load the sample dispute.</p>
          ) : (
            props.cases.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`case-list-item${item.id === caseRecord?.id ? ' is-active' : ''}`}
                onClick={() => props.onSelectCase(item.id)}
              >
                <span className="mono case-list-id">{item.caseId}</span>
                <span>{item.village || 'Village not set'}</span>
                <span className="helper mono">{item.speakers.length} speaker(s)</span>
              </button>
            ))
          )}
        </aside>

        <section className="case-workspace">
          {!caseRecord ? (
            <div className="empty-state">
              <strong>NO CASE SELECTED</strong>
              <p>Use “Create New Case” for a fresh ledger or “Load Sample Rural Dispute” to see a complete two-speaker example.</p>
            </div>
          ) : (
            <>
              <fieldset className="ledger-fieldset">
                <legend>CASE HEADER</legend>
                <div className="field-grid four">
                  <label className="field">
                    <span>Case ID</span>
                    <input className="mono" value={caseRecord.caseId} onChange={(event) => props.onUpdateCase({ caseId: event.currentTarget.value })} />
                  </label>
                  <label className="field">
                    <span>Village</span>
                    <input value={caseRecord.village} onChange={(event) => props.onUpdateCase({ village: event.currentTarget.value })} />
                  </label>
                  <label className="field">
                    <span>Taluk</span>
                    <input value={caseRecord.taluk} onChange={(event) => props.onUpdateCase({ taluk: event.currentTarget.value })} />
                  </label>
                  <label className="field">
                    <span>District</span>
                    <input value={caseRecord.district} onChange={(event) => props.onUpdateCase({ district: event.currentTarget.value })} />
                  </label>
                </div>
              </fieldset>

              <div className="section-rule">
                <span>SPEAKER ACCOUNTS</span>
                <button type="button" className="btn btn-small" onClick={props.onAddSpeaker}>+ ADD SPEAKER</button>
              </div>

              {caseRecord.speakers.map((speaker, index) => (
                <article className="speaker-block" key={speaker.id}>
                  <div className="speaker-head">
                    <span className="speaker-index mono">{String(index + 1).padStart(2, '0')}</span>
                    <label className="field grow">
                      <span>Speaker name</span>
                      <input value={speaker.name} onChange={(event) => props.onUpdateSpeaker(speaker.id, { name: event.currentTarget.value })} />
                    </label>
                    <label className="field grow">
                      <span>Role</span>
                      <input value={speaker.role} onChange={(event) => props.onUpdateSpeaker(speaker.id, { role: event.currentTarget.value })} />
                    </label>
                    <label className="field narrow">
                      <span>Language / dialect</span>
                      <select
                        value={speaker.language}
                        onChange={(event) => props.onUpdateSpeaker(speaker.id, { language: event.currentTarget.value as LanguageTag })}
                      >
                        {languages.map((language) => (
                          <option key={language.value} value={language.value}>{language.label}</option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="btn btn-small btn-danger" onClick={() => props.onRemoveSpeaker(speaker.id)}>REMOVE</button>
                  </div>
                  <label className="field transcript-field">
                    <span>VERBATIM VOICE TRANSCRIPT — direct Wispr Flow dictation or microphone</span>
                    <textarea
                      value={speaker.rawTranscript}
                      placeholder="Speak naturally: who said what, which year, which landmark, whose share, what water turn…"
                      onChange={(event) => {
                        const raw = event.currentTarget.value;
                        props.onUpdateSpeaker(speaker.id, { rawTranscript: raw, normalizedTranscript: raw });
                      }}
                    />
                  </label>
                  <div className="transcript-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!props.voiceSupported || props.busy !== null}
                      onClick={() => props.onVoice(speaker)}
                      title={props.voiceSupported ? 'Capture speech on this device' : 'Voice capture unavailable here; type or use Wispr Flow dictation'}
                    >
                      {props.busy === `voice:${speaker.id}` ? 'LISTENING…' : '● RECORD VOICE'}
                    </button>
                    <span className="helper mono">{speaker.rawTranscript.length} chars captured</span>
                  </div>
                  <div className="normalized-view">
                    <span className="field-caption">NORMALIZED PUNCTUATION VIEW (raw text never overwritten)</span>
                    <p>{speaker.normalizedTranscript || '—'}</p>
                  </div>
                </article>
              ))}

              <div className="extract-bar">
                <div>
                  <strong>STRUCTURED EXTRACTION</strong>
                  <p className="helper">
                    Every fact keeps its exact quote anchor in the speaker transcript.
                    {props.llmConfigured ? '' : ' LLM key not set — the offline parser is active.'}
                  </p>
                </div>
                <div className="heading-actions">
                  <button type="button" className="btn" disabled={props.busy !== null || !props.extractionAllowed} onClick={() => props.onExtract(false)}>
                    {props.busy === 'extract:rule' ? 'RUNNING…' : 'RUN OFFLINE PARSER'}
                  </button>
                  <button type="button" className="btn btn-primary" disabled={props.busy !== null || !props.llmConfigured || !props.extractionAllowed} onClick={() => props.onExtract(true)} title={props.llmConfigured ? 'Use configured LLM endpoint' : 'Set the endpoint and API key in Settings'}>
                    {props.busy === 'extract:llm' ? 'RUNNING…' : 'RUN LLM EXTRACTOR'}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
