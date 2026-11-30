import { useState } from 'react';
import type { CaseRecord, EntityCategory, EntitySource, Speaker } from '../types';

interface ExtractedFactsPanelProps {
  caseRecord: CaseRecord | null;
  onDeleteEntity: (id: string) => void;
  onClearEntities: () => void;
  onGoToCase: () => void;
}

type CategoryFilter = EntityCategory | 'all';
type SourceFilter = EntitySource | 'all';

const categoryOptions: Array<{ value: CategoryFilter; label: string }> = [
  { value: 'all', label: 'All categories' },
  { value: 'person', label: 'Named person' },
  { value: 'kinship', label: 'Kinship term' },
  { value: 'year', label: 'Year / era' },
  { value: 'landmark', label: 'Landmark' },
  { value: 'landShare', label: 'Land share / acreage' },
  { value: 'waterClaim', label: 'Water / borewell' },
  { value: 'event', label: 'Event' }
];

const categoryLabels: Record<EntityCategory, string> = {
  person: 'PERSON',
  kinship: 'KINSHIP',
  year: 'YEAR / ERA',
  landmark: 'LANDMARK',
  landShare: 'LAND SHARE',
  waterClaim: 'WATER CLAIM',
  event: 'EVENT'
};

export function ExtractedFactsPanel(props: ExtractedFactsPanelProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [source, setSource] = useState<SourceFilter>('all');
  const { caseRecord } = props;

  if (!caseRecord) {
    return (
      <div className="panel">
        <div className="empty-state"><strong>NO CASE SELECTED</strong><p>Load or create a case before extracting facts.</p></div>
      </div>
    );
  }

  const speakerNames = new Map(caseRecord.speakers.map((speaker: Speaker) => [speaker.id, speaker.name]));
  const filtered = caseRecord.entities
    .filter((entity) => (category === 'all' || entity.category === category) && (source === 'all' || entity.source === source))
    .sort((left, right) => left.start - right.start);

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>STRUCTURED ENTITY EXTRACTION</h2>
          <p className="helper">{caseRecord.entities.length} fact record(s) anchored to verbatim transcript offsets.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-small" onClick={props.onGoToCase}>EDIT TRANSCRIPTS</button>
          <button type="button" className="btn btn-small btn-danger" disabled={caseRecord.entities.length === 0} onClick={props.onClearEntities}>CLEAR FACTS</button>
        </div>
      </div>

      <div className="filter-bar">
        <label className="field inline">
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.currentTarget.value as CategoryFilter)}>
            {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="field inline">
          <span>Source</span>
          <select value={source} onChange={(event) => setSource(event.currentTarget.value as SourceFilter)}>
            <option value="all">All sources</option>
            <option value="rule">Offline rule parser</option>
            <option value="llm">LLM extractor</option>
          </select>
        </label>
      </div>

      {caseRecord.entities.length === 0 ? (
        <div className="empty-state"><strong>NO FACTS EXTRACTED</strong><p>Run the offline parser or the configured LLM extractor from the Case &amp; Voice tab.</p></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state"><strong>NO MATCHING FACTS</strong><p>Change the category or source filter.</p></div>
      ) : (
        <div className="table-scroll">
          <table className="ledger-table facts-table">
            <thead>
              <tr>
                <th>Speaker</th>
                <th>Type</th>
                <th>Extracted value</th>
                <th>Verbatim quote anchor</th>
                <th>Offset</th>
                <th>Source</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entity) => (
                <tr key={entity.id}>
                  <td>{speakerNames.get(entity.speakerId) ?? '—'}</td>
                  <td><span className="tag">{categoryLabels[entity.category]}</span></td>
                  <td>{entity.value}</td>
                  <td><span className="quote mono">{entity.quote}</span></td>
                  <td className="mono">[{entity.start}–{entity.end}]</td>
                  <td className="mono">{entity.source.toUpperCase()}</td>
                  <td><button type="button" className="btn btn-small btn-danger" onClick={() => props.onDeleteEntity(entity.id)}>DELETE</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
