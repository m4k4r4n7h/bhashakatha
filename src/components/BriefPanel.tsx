import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { CaseRecord, ComparisonRow } from '../types';
import { briefBanner, buildBriefHtml, buildBriefText, timelineEntries } from '../lib/brief';
import { StatusBadge } from './StatusBadge';

interface BriefPanelProps {
  caseRecord: CaseRecord | null;
  rows: ComparisonRow[];
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}

export function BriefPanel(props: BriefPanelProps) {
  const [message, setMessage] = useState('');
  const { caseRecord, rows } = props;

  if (!caseRecord) {
    return (
      <div className="panel">
        <div className="empty-state"><strong>NO CASE SELECTED</strong><p>Create a case before generating a clarity brief.</p></div>
      </div>
    );
  }

  const events = timelineEntries(caseRecord);
  const speakersById = new Map(caseRecord.speakers.map((speaker) => [speaker.id, speaker.name]));

  const downloadHtml = () => {
    const html = buildBriefHtml(caseRecord, rows);
    if (Capacitor.isNativePlatform()) {
      void Share.share({ title: `${caseRecord.caseId} brief HTML`, text: html, dialogTitle: 'Share HTML brief' }).catch(() => {
        setMessage('Share was cancelled.');
      });
      return;
    }
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${caseRecord.caseId}-brief.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMessage('HTML brief downloaded.');
  };

  const shareBrief = async () => {
    const text = buildBriefText(caseRecord, rows);
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title: `${caseRecord.caseId} Clarity Brief`, text, dialogTitle: 'Share clarity brief' });
      } else if (navigator.share) {
        await navigator.share({ title: `${caseRecord.caseId} Clarity Brief`, text });
      } else {
        await copyText(text);
        setMessage('Plain-text brief copied to clipboard.');
        return;
      }
      setMessage('Brief shared.');
    } catch {
      setMessage('Share was cancelled.');
    }
  };

  return (
    <div className="panel brief-panel">
      <div className="panel-heading no-print">
        <div>
          <h2>BILINGUAL PRE-MEDIATION CLARITY BRIEF</h2>
          <p className="helper">Ledger-sheet layout. Prints on one A4 page at compact density.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>PRINT / SAVE PDF</button>
          <button type="button" className="btn" onClick={() => void shareBrief()}>SHARE BRIEF</button>
          <button type="button" className="btn" onClick={downloadHtml}>{Capacitor.isNativePlatform() ? 'SHARE HTML' : 'DOWNLOAD HTML'}</button>
        </div>
      </div>
      {message ? <div className="notice no-print">{message}</div> : null}

      <article className="brief-print">
        <div className="brief-banner">{briefBanner}</div>
        <header className="brief-header">
          <div>
            <h3>{caseRecord.caseId} — PRE-MEDIATION CLARITY BRIEF</h3>
            <p className="mono">Village / गाँव: {caseRecord.village} | Taluk / तालुक: {caseRecord.taluk} | District / ज़िला: {caseRecord.district}</p>
          </div>
          <div className="brief-stamp mono">
            GENERATED<br />{new Date().toLocaleDateString('en-IN')}
          </div>
        </header>

        <section className="brief-section">
          <h4>1. CHRONOLOGICAL EVENT TABLE / कालानुक्रमिक घटना सारणी</h4>
          <table className="print-table">
            <thead><tr><th>Event / घटना</th><th>Speaker / वक्ता</th><th>Verbatim quote / मूल उद्धरण</th></tr></thead>
            <tbody>
              {events.length === 0 ? (
                <tr><td colSpan={3}>No dated events extracted yet.</td></tr>
              ) : (
                events.map((entry, index) => (
                  <tr key={`${entry.speakerName}-${index}`}>
                    <td>{entry.value}</td>
                    <td>{entry.speakerName}</td>
                    <td className="mono">{entry.quote}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="brief-section">
          <h4>2. DISCREPANCY CHECKLIST FOR MEDIATOR / PARALEGAL REVIEW / मतभेद सूची</h4>
          <table className="print-table">
            <thead><tr><th>Subject / विषय</th><th>Status / स्थिति</th><th>Objective difference / तथ्यात्मक अंतर</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td>{row.title}</td>
                  <td><StatusBadge status={row.status} /></td>
                  <td>{row.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="brief-section">
          <h4>3. SPEAKER QUOTE INDEX / वक्ता उद्धरण सूचकांक</h4>
          <table className="print-table">
            <thead><tr><th>Speaker / वक्ता</th><th>Language / भाषा</th><th>Quote anchors / उद्धरण</th></tr></thead>
            <tbody>
              {caseRecord.speakers.map((speaker) => {
                const quotes = caseRecord.entities.filter((entity) => entity.speakerId === speaker.id);
                return (
                  <tr key={speaker.id}>
                    <td>{speaker.name}<br /><small>{speaker.role}</small></td>
                    <td className="mono">{speaker.language}</td>
                    <td className="mono">
                      {quotes.length === 0 ? 'No facts extracted.' : quotes.map((entity) => `[${entity.label}] ${entity.quote}`).join(' | ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <footer className="brief-footer">
          <div><strong>हिन्दी:</strong> यह केवल मध्यस्थता-पूर्व अभिलेखीय सहायता है। सभी बिंदुओं की मानवीय पुष्टि आवश्यक है।</div>
          <div><strong>ಕನ್ನಡ:</strong> ಇದು ಮಧ್ಯಸ್ಥಿಕೆ-ಪೂರ್ವ ದಾಖಲೆ ಸಹಾಯ ಮಾತ್ರ. ಎಲ್ಲ ಅಂಶಗಳ ಮಾನವ ದೃಢೀಕರಣ ಅಗತ್ಯ.</div>
          <div className="mono">BK / FIELD LEDGER — {speakersById.size} speaker account(s) indexed</div>
        </footer>
      </article>
    </div>
  );
}
