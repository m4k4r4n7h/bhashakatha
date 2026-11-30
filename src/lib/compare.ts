import type { ComparisonRow, ComparisonSide, ComparisonStatus, EntityCategory, ExtractedEntity, Speaker } from '../types';
import { numbersFrom, unique } from './normalize';

interface Dimension {
  key: string;
  title: string;
  categories: EntityCategory[];
}

const dimensions: Dimension[] = [
  { key: 'landShare', title: 'Land Share / Acreage', categories: ['landShare'] },
  { key: 'boundary', title: 'Boundary Landmarks', categories: ['landmark'] },
  { key: 'water', title: 'Water / Borewell Rights', categories: ['waterClaim'] },
  { key: 'timeline', title: 'Event Timeline', categories: ['year', 'event'] }
];

const timeLabels: Array<{ token: string; label: string }> = [
  { token: 'morning', label: 'morning' },
  { token: 'evening', label: 'evening' },
  { token: 'night', label: 'night' },
  { token: 'timer', label: 'timer-based turn' },
  { token: 'week', label: 'weekly rotation' },
  { token: 'सुबह', label: 'morning' },
  { token: 'शाम', label: 'evening' },
  { token: 'ಬೆಳಿಗ್ಗೆ', label: 'morning' },
  { token: 'ಸಂಜೆ', label: 'evening' }
];

function sideFor(speaker: Speaker | undefined, entities: ExtractedEntity[], categories: EntityCategory[]): ComparisonSide {
  if (!speaker) {
    return { speakerName: 'Second account not recorded', value: '—', quote: '' };
  }
  const matched = entities
    .filter((entity) => entity.speakerId === speaker.id && categories.includes(entity.category))
    .sort((left, right) => left.start - right.start);
  const values = unique(matched.map((entity) => entity.value));
  const quotes = unique(matched.map((entity) => `“${entity.quote}”`));
  return {
    speakerName: speaker.name,
    value: values.length > 0 ? values.join('; ') : 'Not stated in this account',
    quote: quotes.join(' ')
  };
}

function phrases(value: string): string[] {
  if (value === 'Not stated in this account' || value === '—') {
    return [];
  }
  return unique(value.split(';').map((part) => part.trim()).filter(Boolean));
}

function list(values: string[]): string {
  if (values.length === 0) {
    return 'no specific value';
  }
  if (values.length === 1) {
    return values[0];
  }
  return `${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`;
}

function landStatus(left: string, right: string): { status: ComparisonStatus; summary: string } {
  const leftValues = phrases(left);
  const rightValues = phrases(right);
  if (leftValues.length === 0 || rightValues.length === 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      summary: 'One account does not state a numeric share. Confirm the acreage with both speakers.'
    };
  }
  const shared = leftValues.filter((value) => rightValues.some((other) => other.toLowerCase() === value.toLowerCase()));
  if (shared.length > 0) {
    return {
      status: 'ALIGNED',
      summary: `Both accounts state ${list(shared)} as a land share. The accounts use different wording for the total land described.`
    };
  }
  return {
    status: 'DISCREPANCY',
    summary: `Stated acreage differs: ${list(leftValues)} against ${list(rightValues)}. Reconcile the figures with records.`
  };
}

function boundaryStatus(left: string, right: string): { status: ComparisonStatus; summary: string } {
  const leftTokens = phrases(left);
  const rightTokens = phrases(right);
  if (leftTokens.length === 0 || rightTokens.length === 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      summary: 'A boundary landmark is missing from at least one account. Record it before mediation.'
    };
  }
  const matches = (value: string, others: string[]) => others.some((other) => other.toLowerCase() === value.toLowerCase());
  const shared = leftTokens.filter((token) => matches(token, rightTokens));
  const onlyLeft = leftTokens.filter((token) => !matches(token, rightTokens));
  const onlyRight = rightTokens.filter((token) => !matches(token, leftTokens));
  if (onlyLeft.length === 0 && onlyRight.length === 0) {
    return { status: 'ALIGNED', summary: `Both accounts name the same landmarks: ${list(shared)}.` };
  }
  const parts: string[] = [];
  if (shared.length > 0) {
    parts.push(`Both name ${list(shared)}`);
  }
  if (onlyLeft.length > 0) {
    parts.push(`Speaker A alone names ${list(onlyLeft)}`);
  }
  if (onlyRight.length > 0) {
    parts.push(`Speaker B alone names ${list(onlyRight)}`);
  }
  return { status: 'DISCREPANCY', summary: `${parts.join('; ')}. Verify each marker on the ground.` };
}

function timeProfile(value: string): string[] {
  const lower = value.toLowerCase();
  return unique(timeLabels.filter((item) => lower.includes(item.token)).map((item) => item.label));
}

function waterStatus(left: string, right: string): { status: ComparisonStatus; summary: string } {
  const leftTimes = timeProfile(left);
  const rightTimes = timeProfile(right);
  if (leftTimes.length === 0 || rightTimes.length === 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      summary: 'The borewell schedule is not fully stated in one account. Confirm the daily turn timing.'
    };
  }
  const same = leftTimes.length === rightTimes.length && leftTimes.every((time) => rightTimes.includes(time));
  return {
    status: same ? 'ALIGNED' : 'DISCREPANCY',
    summary: same
      ? `Both accounts describe the same schedule: ${list(leftTimes)}.`
      : `Speaker A records ${list(leftTimes)}; Speaker B records ${list(rightTimes)}. The stated timings do not match.`
  };
}

function timelineStatus(left: string, right: string): { status: ComparisonStatus; summary: string } {
  const leftYears = unique(numbersFrom(left).filter((value) => value >= 1900 && value <= 2100).map(String));
  const rightYears = unique(numbersFrom(right).filter((value) => value >= 1900 && value <= 2100).map(String));
  if (leftYears.length === 0 || rightYears.length === 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      summary: 'A dated event is missing from one account. Ask each speaker for the year or season.'
    };
  }
  const shared = leftYears.filter((year) => rightYears.includes(year));
  if (shared.length > 0) {
    return {
      status: 'ALIGNED',
      summary: `Both accounts refer to ${list(shared)}. Event wording differs but the date reference matches.`
    };
  }
  return {
    status: 'DISCREPANCY',
    summary: `Dated references differ: ${list(leftYears)} against ${list(rightYears)}. Check the event sequence.`
  };
}

export function compareAccounts(speakers: Speaker[], entities: ExtractedEntity[]): ComparisonRow[] {
  const first = speakers[0];
  const second = speakers[1];
  return dimensions.map((dimension) => {
    const sideA = sideFor(first, entities, dimension.categories);
    const sideB = sideFor(second, entities, dimension.categories);
    let result: { status: ComparisonStatus; summary: string };
    if (!second) {
      result = {
        status: 'NEEDS_CLARIFICATION',
        summary: 'Only one speaker account is recorded for this case. Add a second account to compare.'
      };
    } else if (dimension.key === 'landShare') {
      result = landStatus(sideA.value, sideB.value);
    } else if (dimension.key === 'boundary') {
      result = boundaryStatus(sideA.value, sideB.value);
    } else if (dimension.key === 'water') {
      result = waterStatus(sideA.value, sideB.value);
    } else {
      result = timelineStatus(sideA.value, sideB.value);
    }
    return {
      key: dimension.key,
      title: dimension.title,
      status: result.status,
      summary: result.summary,
      speakerA: sideA,
      speakerB: sideB
    };
  });
}

export function countByStatus(rows: ComparisonRow[], status: ComparisonStatus): number {
  return rows.filter((row) => row.status === status).length;
}
