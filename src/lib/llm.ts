import type { EntityCategory, ExtractedEntity, LlmConfig, Speaker } from '../types';
import { uid } from './id';
import { compact, normalizePunctuation } from './normalize';

interface RawLlmEntity {
  category?: string;
  label?: string;
  value?: string;
  quote?: string;
}

const categories: EntityCategory[] = ['person', 'kinship', 'year', 'landmark', 'landShare', 'waterClaim', 'event'];

function systemPrompt(): string {
  return [
    'You extract land-memory facts from a rural Indian oral account.',
    'Return JSON only, shaped as {"entities":[...]}.',
    'Each entity has category, label, value and quote.',
    'Allowed categories: person, kinship, year, landmark, landShare, waterClaim, event.',
    'The quote must be copied character-for-character from the supplied transcript, never paraphrased.',
    'Do not give legal advice or decide who is correct.'
  ].join(' ');
}

function userPrompt(speaker: Speaker): string {
  return [
    `Speaker: ${speaker.name} (${speaker.role}); language tag: ${speaker.language}.`,
    'Transcript:',
    speaker.rawTranscript
  ].join('\n');
}

function parseEntities(text: string, speaker: Speaker): ExtractedEntity[] {
  const cleaned = text
    .replace(/^```(?:json)?/gi, '')
    .replace(/```$/g, '')
    .trim();
  const parsed = JSON.parse(cleaned) as { entities?: RawLlmEntity[] } | RawLlmEntity[];
  const list = Array.isArray(parsed) ? parsed : parsed.entities ?? [];
  const entities: ExtractedEntity[] = [];
  for (const item of list) {
    const category = item.category as EntityCategory;
    const quote = (item.quote ?? '').trim();
    if (!categories.includes(category) || !quote) {
      continue;
    }
    const start = speaker.rawTranscript.indexOf(quote);
    if (start < 0) {
      continue;
    }
    const value = (item.value ?? quote).trim() || quote;
    entities.push({
      id: uid('llm'),
      speakerId: speaker.id,
      category,
      label: (item.label ?? category).trim(),
      value: compact(value, 200),
      quote: compact(speaker.rawTranscript.slice(start, start + quote.length), 260),
      normalizedQuote: normalizePunctuation(quote),
      start,
      end: start + quote.length,
      source: 'llm'
    });
  }
  return entities;
}

async function callOpenAi(speaker: Speaker, config: LlmConfig): Promise<string> {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const response = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt() },
        { role: 'user', content: userPrompt(speaker) }
      ]
    })
  });
  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status})`);
  }
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return payload.choices?.[0]?.message?.content ?? '';
}

async function callGemini(speaker: Speaker, config: LlmConfig): Promise<string> {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const model = encodeURIComponent(config.model);
  const key = encodeURIComponent(config.apiKey);
  const response = await fetch(`${endpoint}/models/${model}:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${systemPrompt()}\n\n${userPrompt(speaker)}` }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' }
    })
  });
  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status})`);
  }
  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return (payload.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('');
}

export async function extractWithLlm(speaker: Speaker, config: LlmConfig): Promise<ExtractedEntity[]> {
  if (!speaker.rawTranscript.trim()) {
    return [];
  }
  if (!config.apiKey.trim() || !config.endpoint.trim() || !config.model.trim()) {
    throw new Error('Configure the LLM endpoint, model and API key in Settings.');
  }
  const text = config.provider === 'gemini' ? await callGemini(speaker, config) : await callOpenAi(speaker, config);
  if (!text.trim()) {
    throw new Error('The LLM returned an empty response.');
  }
  return parseEntities(text, speaker);
}
