import type { CaseRecord, ComparisonRow, TimelineEntry } from '../types';
import { compact, escapeHtml } from './normalize';

export const briefBanner = 'PRE-MEDIATION DOCUMENTATION AID ONLY — NOT LEGAL ADVICE. ALL ITEMS REQUIRE HUMAN CONFIRMATION.';

interface SortableTimelineEntry extends TimelineEntry {
  sortYear: number;
  sortIndex: number;
}

export function timelineEntries(caseRecord: CaseRecord): TimelineEntry[] {
  const names = new Map(caseRecord.speakers.map((speaker) => [speaker.id, speaker.name]));
  return caseRecord.entities
    .filter((entity) => entity.category === 'year' || entity.category === 'event')
    .map((entity) => {
      const year = entity.value.match(/(?:19|20)\d{2}/);
      return {
        label: entity.label,
        value: entity.value,
        speakerName: names.get(entity.speakerId) ?? 'Unknown speaker',
        quote: entity.quote,
        sortYear: year ? Number(year[0]) : 9999,
        sortIndex: entity.start
      };
    })
    .sort((left: SortableTimelineEntry, right: SortableTimelineEntry) => left.sortYear - right.sortYear || left.sortIndex - right.sortIndex)
}

export function buildBriefText(caseRecord: CaseRecord, rows: ComparisonRow[]): string {
  const lines: string[] = [];
  lines.push(briefBanner);
  lines.push('');
  lines.push(`CASE ${caseRecord.caseId}`);
  lines.push(`Village: ${caseRecord.village} | Taluk: ${caseRecord.taluk} | District: ${caseRecord.district}`);
  lines.push(`Generated: ${new Date().toLocaleString('en-IN')}`);
  lines.push(`Speakers: ${caseRecord.speakers.map((speaker) => `${speaker.name} (${speaker.role})`).join('; ') || 'None recorded'}`);
  lines.push('');
  lines.push('CHRONOLOGICAL EVENT TABLE');
  for (const entry of timelineEntries(caseRecord)) {
    lines.push(`${entry.value} | ${entry.speakerName} | ${entry.quote}`);
  }
  lines.push('');
  lines.push('DISCREPANCY CHECKLIST');
  for (const row of rows) {
    lines.push(`[${row.status}] ${row.title}: ${row.summary}`);
  }
  lines.push('');
  lines.push('SPEAKER QUOTE INDEX');
  for (const speaker of caseRecord.speakers) {
    lines.push(`${speaker.name} — ${speaker.language}:`);
    const quotes = caseRecord.entities
      .filter((entity) => entity.speakerId === speaker.id)
      .map((entity) => `${entity.label}: ${entity.quote}`);
    for (const quote of quotes) {
      lines.push(`  ${quote}`);
    }
  }
  lines.push('');
  lines.push('हिन्दी सारांश: यह केवल मध्यस्थता-पूर्व अभिलेखीय सहायता है। सभी बिंदुओं की मानवीय पुष्टि आवश्यक है।');
  lines.push('ಕನ್ನಡ ಸಾರಾಂಶ: ಇದು ಮಧ್ಯಸ್ಥಿಕೆ-ಪೂರ್ವ ದಾಖಲೆ ಸಹಾಯ ಮಾತ್ರ. ಎಲ್ಲ ಅಂಶಗಳ ಮಾನವ ದೃಢೀಕರಣ ಅಗತ್ಯ.');
  return lines.join('\n');
}

export function buildBriefHtml(caseRecord: CaseRecord, rows: ComparisonRow[]): string {
  const events = timelineEntries(caseRecord);
  const eventRows = events.length
    ? events
        .map(
          (entry) =>
            `<tr><td>${escapeHtml(entry.value)}</td><td>${escapeHtml(entry.speakerName)}</td><td>${escapeHtml(entry.quote)}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">No dated events extracted yet.</td></tr>';
  const checklistRows = rows
    .map(
      (row) =>
        `<tr><td>${escapeHtml(row.title)}</td><td>${escapeHtml(row.status)}</td><td>${escapeHtml(row.summary)}</td><td>${escapeHtml(row.speakerA.quote)} ${escapeHtml(row.speakerB.quote)}</td></tr>`
    )
    .join('');
  const quoteRows = caseRecord.speakers
    .map((speaker) => {
      const quotes = caseRecord.entities
        .filter((entity) => entity.speakerId === speaker.id)
        .map((entity) => `<li>${escapeHtml(entity.label)}: ${escapeHtml(entity.quote)}</li>`)
        .join('');
      return `<h3>${escapeHtml(speaker.name)} <small>${escapeHtml(speaker.role)} / ${escapeHtml(speaker.language)}</small></h3><ul>${quotes || '<li>No facts extracted yet.</li>'}</ul>`;
    })
    .join('');
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    `<title>${escapeHtml(caseRecord.caseId)} Bilingual Clarity Brief</title>`,
    '<style>',
    'body{font:11px/1.4 Arial,sans-serif;color:#222;background:#fff;margin:16mm}',
    'h1{font-size:17px;margin:0 0 4px;border-bottom:3px solid #ff8800;padding-bottom:4px}',
    'h2{font-size:12px;margin:12px 0 4px;text-transform:uppercase;background:#d4d0c8;padding:3px 5px}',
    'h3{font-size:12px;margin:8px 0 2px}small{font-weight:normal;color:#555}',
    '.banner{border:2px solid #a82828;padding:6px;font-weight:bold;text-align:center;margin-bottom:8px}',
    'table{width:100%;border-collapse:collapse;margin-top:4px}',
    'th,td{border:1px solid #777;padding:3px 4px;text-align:left;vertical-align:top}',
    'th{background:#e0ddd5;font-size:10px;text-transform:uppercase}',
    'ul{margin:2px 0 6px 16px;padding:0}li{margin:1px 0}',
    '.bilingual{border-top:1px solid #777;margin-top:10px;padding-top:5px;font-size:10px}',
    '</style>',
    '</head>',
    '<body>',
    '<div class="banner">',
    briefBanner,
    '</div>',
    `<h1>${escapeHtml(caseRecord.caseId)} — Pre-Mediation Clarity Brief / मध्यस्थता-पूर्व स्पष्टता विवरण</h1>`,
    `<p>Village/गाँव: ${escapeHtml(caseRecord.village)} | Taluk/तालुक: ${escapeHtml(caseRecord.taluk)} | District/ज़िला: ${escapeHtml(caseRecord.district)} | Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>`,
    '<h2>Chronological Event Table / कालानुक्रमिक घटना सारणी</h2>',
    `<table><thead><tr><th>Event / घटना</th><th>Speaker / वक्ता</th><th>Verbatim Quote / मूल उद्धरण</th></tr></thead><tbody>${eventRows}</tbody></table>`,
    '<h2>Discrepancy Checklist / मतभेद सूची</h2>',
    `<table><thead><tr><th>Subject / विषय</th><th>Status / स्थिति</th><th>Objective Difference / तथ्यात्मक अंतर</th><th>Quote Anchor / उद्धरण</th></tr></thead><tbody>${checklistRows}</tbody></table>`,
    '<h2>Speaker Quote Index / वक्ता उद्धरण सूचकांक</h2>',
    quoteRows,
    `<div class="bilingual"><strong>हिन्दी:</strong> ${escapeHtml(compact('यह केवल मध्यस्थता-पूर्व अभिलेखीय सहायता है। सभी बिंदुओं की मानवीय पुष्टि आवश्यक है।', 300))}<br /><strong>ಕನ್ನಡ:</strong> ${escapeHtml(compact('ಇದು ಮಧ್ಯಸ್ಥಿಕೆ-ಪೂರ್ವ ದಾಖಲೆ ಸಹಾಯ ಮಾತ್ರ. ಎಲ್ಲ ಅಂಶಗಳ ಮಾನವ ದೃಢೀಕರಣ ಅಗತ್ಯ.', 300))}</div>`,
    '</body>',
    '</html>'
  ].join('\n');
}
