import type { EntityCategory, ExtractedEntity, LlmConfig, Speaker } from '../types';
import { uid } from './id';
import { compact, normalizePunctuation } from './normalize';
import { extractWithLlm } from './llm';

interface TermRule {
  category: EntityCategory;
  label: string;
  terms: string[];
}

const kinshipRule: TermRule = {
  category: 'kinship',
  label: 'Kinship / Family Role',
  terms: [
    'chachaji',
    'chacha',
    'uncle',
    'pitaji',
    'father',
    'brother',
    'bhai',
    'son',
    'beta',
    'cousin',
    'mama',
    'dada',
    'grandfather',
    'चाचाजी',
    'चाचा',
    'अंकल',
    'पिताजी',
    'भाई',
    'बेटा',
    'कजिन',
    'ಚಿಕ್ಕಪ್ಪ',
    'ಅಣ್ಣ',
    'ತಮ್ಮ',
    'ತಂದೆ',
    'ಮಗ'
  ]
};

const landmarkRule: TermRule = {
  category: 'landmark',
  label: 'Physical Landmark',
  terms: [
    'banyan tree',
    'survey stone',
    'boundary stone',
    'borewell',
    'bore well',
    'tube well',
    'canal',
    'bund',
    'well',
    'tank',
    'field',
    'peepal',
    'banyan',
    'बरगद',
    'कुआँ',
    'बोरवेल',
    'नहर',
    'सर्वे पत्थर',
    'ಬಾವಿ',
    'ಬೋರ್‍ವೆಲ್',
    'ಕಾಲುವೆ',
    'ಗಡಿ ಕಲ್ಲು',
    'ಅಲೆಮರ'
  ]
};

const eraRule: TermRule = {
  category: 'year',
  label: 'Era / Time Marker',
  terms: ['monsoon', 'partition', 'harvest', 'साल', 'वर्ष', 'मानसून', 'बंटवारा', 'ಮಳೆಗಾಲ', 'ಹಂಚಿಕೆ']
};

const waterRule: TermRule = {
  category: 'waterClaim',
  label: 'Water / Borewell Claim',
  terms: [
    'borewell',
    'bore well',
    'tube well',
    'water',
    'well',
    'बोरवेल',
    'पानी',
    'कुआँ',
    'ಬೋರ್‍�ೆಲ್',
    'ಬಾವಿ',
    'ನೀರು'
  ]
};

const eventRule: TermRule = {
  category: 'event',
  label: 'Life / Land Event',
  terms: [
    'partition',
    'partitioned',
    'bought',
    'sold',
    'registered',
    'mutation',
    'handed over',
    'dispute',
    'बंटवारा',
    'खरीदा',
    'बेचा',
    'हस्तांतरित',
    'ವಿವಾದ',
    'ಹಂಚಿಕೆ',
    'ಖರೀದಿ'
  ]
};

const timeTokens = [
  'morning',
  'evening',
  'night',
  'hour',
  'timer',
  'week',
  'day',
  'सुबह',
  'शाम',
  'रात',
  'ಬೆಳಿಗ್ಗೆ',
  'ಸಂಜೆ',
  '6',
  '7',
  '8',
  '5'
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clauseAround(raw: string, start: number, end: number): { start: number; end: number; text: string } {
  let from = start;
  while (from > 0 && !/[.।!?;]/.test(raw[from - 1])) {
    from -= 1;
  }
  let to = end;
  while (to < raw.length && !/[.।!?;]/.test(raw[to])) {
    to += 1;
  }
  return { start: from, end: to, text: raw.slice(from, to).trim() };
}

function makeEntity(
  speakerId: string,
  category: EntityCategory,
  label: string,
  value: string,
  quote: string,
  start: number,
  end: number,
  source: ExtractedEntity['source']
): ExtractedEntity {
  return {
    id: uid('ent'),
    speakerId,
    category,
    label,
    value: compact(value, 200),
    quote: compact(quote, 260),
    normalizedQuote: normalizePunctuation(quote),
    start,
    end,
    source
  };
}

function addTermMatches(raw: string, speakerId: string, rule: TermRule, source: ExtractedEntity['source']): ExtractedEntity[] {
  const negatives = ['nahi', 'not ', 'no ', 'absent', 'removed', 'नहीं', 'नाही', 'ಇಲ್ಲ'];
  const alternation = [...rule.terms]
    .sort((left, right) => right.length - left.length)
    .map(escapeRegExp)
    .join('|');
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])(${alternation})(?=$|[^\\p{L}\\p{N}])`, 'giu');
  const entities: ExtractedEntity[] = [];
  let match = pattern.exec(raw);
  while (match !== null) {
    const term = match[2];
    if (term) {
      const start = match.index + match[1].length;
      const afterTerm = raw.slice(start + term.length, start + term.length + 30).toLowerCase();
      const isAbsent = rule.category === 'landmark' && negatives.some((token) => afterTerm.includes(token));
      const value = isAbsent ? `${term} — reported absent` : term;
      entities.push(makeEntity(speakerId, rule.category, rule.label, value, term, start, start + term.length, source));
    }
    match = pattern.exec(raw);
  }
  return entities;
}

function addClauseMatches(
  raw: string,
  speakerId: string,
  rule: TermRule,
  source: ExtractedEntity['source'],
  filter?: (clause: string) => boolean
): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];
  const seen = new Set<string>();
  const terms = addTermMatches(raw, speakerId, rule, source);
  for (const term of terms) {
    const clause = clauseAround(raw, term.start, term.end);
    if (!clause.text || seen.has(clause.text.toLowerCase()) || (filter && !filter(clause.text))) {
      continue;
    }
    seen.add(clause.text.toLowerCase());
    entities.push(
      makeEntity(speakerId, rule.category, rule.label, clause.text, clause.text, clause.start, clause.end, source)
    );
  }
  return entities;
}

function addNumberEntities(raw: string, speakerId: string, source: ExtractedEntity['source']): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];
  const acrePattern = /(\d+(?:\.\d+)?)\s*(?:acres?|acre|ekar|एकर|ಎಕರೆ)/giu;
  let match = acrePattern.exec(raw);
  while (match !== null) {
    entities.push(
      makeEntity(speakerId, 'landShare', 'Land Share / Acreage', match[0], match[0], match.index, match.index + match[0].length, source)
    );
    match = acrePattern.exec(raw);
  }
  const sharePattern = /(?:one[- ]half|half|equal share|50[- ]?50|आधा|अर्धा|ಅರ್ಧ)\s*(?:share|hissa|हिस्सा|ಪಾಲು)?/giu;
  match = sharePattern.exec(raw);
  while (match !== null) {
    entities.push(
      makeEntity(speakerId, 'landShare', 'Land Share / Acreage', match[0], match[0], match.index, match.index + match[0].length, source)
    );
    match = sharePattern.exec(raw);
  }
  return entities;
}

function addYearEntities(raw: string, speakerId: string, source: ExtractedEntity['source']): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];
  const pattern = /(?:19|20)\d{2}/gu;
  let match = pattern.exec(raw);
  while (match !== null) {
    entities.push(
      makeEntity(speakerId, 'year', 'Year / Calendar Reference', match[0], match[0], match.index, match.index + match[0].length, source)
    );
    match = pattern.exec(raw);
  }
  return entities;
}

function addPersonEntities(raw: string, speakerId: string, source: ExtractedEntity['source']): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];
  const particles = new Set(['ne', 'ko', 'ke', 'hai', 'tha', 'the', 'aur', 'and', 'से', 'के', 'ने', 'ಕೆ']);
  const pattern = /(?:chachaji|chacha|uncle|pitaji|father|brother|bhai|cousin|चाचा|अंकल|पिताजी|भाई|ಅಣ್ಣ|ತಂದೆ)\s+([A-Z][a-zA-Z]+|[\u0900-\u097F\u0C80-\u0CFF]+)/giu;
  let match = pattern.exec(raw);
  while (match !== null) {
    const name = match[1];
    if (name && name.length >= 3 && !particles.has(name.toLowerCase())) {
      entities.push(
        makeEntity(speakerId, 'person', 'Named Person', name, match[0], match.index, match.index + match[0].length, source)
      );
    }
    match = pattern.exec(raw);
  }
  return entities;
}

export function dedupeEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
  const seen = new Set<string>();
  return entities.filter((entity) => {
    const key = `${entity.speakerId}|${entity.category}|${entity.quote.toLowerCase().replace(/\s+/g, ' ').trim()}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function extractRuleBased(speaker: Speaker): ExtractedEntity[] {
  const raw = speaker.rawTranscript;
  if (!raw.trim()) {
    return [];
  }
  const source = 'rule' as const;
  const entities = [
    ...addYearEntities(raw, speaker.id, source),
    ...addNumberEntities(raw, speaker.id, source),
    ...addTermMatches(raw, speaker.id, kinshipRule, source),
    ...addTermMatches(raw, speaker.id, landmarkRule, source),
    ...addTermMatches(raw, speaker.id, eraRule, source),
    ...addPersonEntities(raw, speaker.id, source),
    ...addClauseMatches(raw, speaker.id, waterRule, source, (clause) => {
      const lower = clause.toLowerCase();
      return timeTokens.some((token) => lower.includes(token));
    }),
    ...addClauseMatches(raw, speaker.id, eventRule, source)
  ];
  return dedupeEntities(entities);
}

export async function extractCaseEntities(
  speakers: Speaker[],
  useLlm: boolean,
  config: LlmConfig
): Promise<ExtractedEntity[]> {
  const entities: ExtractedEntity[] = [];
  for (const speaker of speakers) {
    if (useLlm) {
      const llmEntities = await extractWithLlm(speaker, config);
      entities.push(...llmEntities);
      if (llmEntities.length > 0) {
        continue;
      }
    }
    if (speaker.rawTranscript.trim()) {
      entities.push(...extractRuleBased(speaker));
    }
  }
  return dedupeEntities(entities);
}
