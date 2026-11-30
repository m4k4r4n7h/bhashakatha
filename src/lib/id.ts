export function uid(prefix: string): string {
  const time = Date.now().toString(36).slice(-5);
  const random = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${time}${random}`;
}

export function nextCaseId(existingIds: string[]): string {
  const year = new Date().getFullYear();
  const sequence = existingIds
    .map((value) => value.match(/^BK-(\d{4})-(\d+)$/))
    .filter((match): match is RegExpMatchArray => match !== null && match[1] === String(year))
    .reduce((max, match) => Math.max(max, Number(match[2])), 0);
  return `BK-${year}-${String(sequence + 1).padStart(2, '0')}`;
}
