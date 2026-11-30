import type { CaseRecord, Speaker } from '../types';
import { normalizePunctuation } from '../lib/normalize';

function speaker(id: string, name: string, role: string, language: Speaker['language'], raw: string): Speaker {
  return {
    id,
    name,
    role,
    language,
    rawTranscript: raw,
    normalizedTranscript: normalizePunctuation(raw)
  };
}

const elderRaw = 'Year 1998 mein hamare pitaji ne 4 acre ka partition kiya tha. Main chacha Rameshappa, us time present tha. Banyan tree ke neeche survey stone tha, wahi boundary thi. Aaj bhi wohi banyan tree aur bund hain. Borewell 6 se 8 morning chalta hai, uske baad cousin ko turn dete hain. Water ka time strictly morning hai. Mera hissa 2 acre tha, brother ko 2 acre mila. Survey stone ab bhi hai.';

const cousinRaw = '1998 partition ke baad mera hissa 2 acre hai, uncle Rameshappa ke paas bhi 2 acre hai. Boundary maine measure kiya to canal aur borewell ke paas ka bund mila. Banyan tree to shared landmark hai lekin survey stone ab nahi milta. Borewell ka turn evening 5 se 7 hai; morning wala timer uncle ne change kiya tha. Naale se water rotation week-wise chalta hai. Main cousin Manjunath, father ke baad se yahi jameen dekhta hoon.';

export function createSampleCase(caseId: string): CaseRecord {
  const now = new Date().toISOString();
  return {
    id: `case_sample_${caseId.replace(/[^A-Za-z0-9]/g, '')}`,
    caseId,
    village: 'Hosakote',
    taluk: 'Hosakote Taluk',
    district: 'Bengaluru Rural',
    createdAt: now,
    updatedAt: now,
    speakers: [
      speaker('sample_speaker_a', 'Rameshappa Naik', 'Elder uncle / family elder', 'hinglish', elderRaw),
      speaker('sample_speaker_b', 'Manjunath Naik', 'Cousin / adjacent plot holder', 'hinglish', cousinRaw)
    ],
    entities: []
  };
}
