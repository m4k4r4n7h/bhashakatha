export function normalizePunctuation(raw: string): string {
  if (!raw.trim()) {
    return '';
  }
  let text = raw.replace(/\s+/g, ' ').trim();
  text = text.replace(/\s+([,.;:!?])/g, '$1');
  text = text.replace(/([,;:!?])(?=[A-Za-z\u0900-\u097F\u0C80-\u0CFF])/g, '$1 ');
  text = text.replace(/\s*([.!?।])\s*/g, '$1 ');
  text = text.replace(/ {2,}/g, ' ').trim();
  if (!/[.!?।]$/.test(text)) {
    text = `${text}.`;
  }
  return text;
}

export function compact(text: string, limit = 220): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > limit ? `${clean.slice(0, limit - 1).trimEnd()}…` : clean;
}

export function quoteFrom(raw: string, start: number, end: number): string {
  return compact(raw.slice(Math.max(0, start), Math.min(raw.length, end)).trim(), 260);
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function numbersFrom(text: string): number[] {
  const matches = text.match(/\d+(?:\.\d+)?/g) ?? [];
  return matches.map((value) => Number(value)).filter((value) => Number.isFinite(value));
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
