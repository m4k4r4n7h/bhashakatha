import type { CaseRecord, ComparisonRow } from '../types';
import { StatusBadge } from './StatusBadge';
import { countByStatus } from '../lib/compare';

interface ComparePanelProps {
  caseRecord: CaseRecord | null;
  rows: ComparisonRow[];
  onGoToFacts: () => void;
}

export function ComparePanel(props: ComparePanelProps) {
  const { caseRecord, rows } = props;
  if (!caseRecord) {
    return (
      <div className="panel">
        <div className="empty-state"><strong>NO CASE SELECTED</strong><p>Create a case to compare stakeholder accounts.</p></div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>CROSS-ACCOUNT COMPARISON</h2>
          <p className="helper">Objective differences only. No legal ruling is issued.</p>
        </div>
        <div className="heading-actions">
          <span className="mono mini-stat">ALIGNED {countByStatus(rows, 'ALIGNED')}</span>
          <span className="mono mini-stat">DISCREPANCY {countByStatus(rows, 'DISCREPANCY')}</span>
          <span className="mono mini-stat">NEEDS CLARIFICATION {countByStatus(rows, 'NEEDS_CLARIFICATION')}</span>
          <button type="button" className="btn btn-small" onClick={props.onGoToFacts}>VIEW FACT SOURCES</button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty-state"><strong>NO COMPARISON AVAILABLE</strong><p>Extract facts first.</p></div>
      ) : (
        <div className="table-scroll">
          <table className="ledger-table compare-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>{caseRecord.speakers[0]?.name ?? 'Speaker A'}</th>
                <th>{caseRecord.speakers[1]?.name ?? 'Speaker B'}</th>
                <th>Status</th>
                <th>Objective difference</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.title}</th>
                  <td>
                    <strong className="mono value-line">{row.speakerA.value}</strong>
                    <div className="quote mono">{row.speakerA.quote || 'No quote recorded.'}</div>
                    <small className="helper">{row.speakerA.speakerName}</small>
                  </td>
                  <td>
                    <strong className="mono value-line">{row.speakerB.value}</strong>
                    <div className="quote mono">{row.speakerB.quote || 'No quote recorded.'}</div>
                    <small className="helper">{row.speakerB.speakerName}</small>
                  </td>
                  <td><StatusBadge status={row.status} /></td>
                  <td>{row.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
