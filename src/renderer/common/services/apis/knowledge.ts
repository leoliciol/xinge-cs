import { GET, POST } from '../common/api/request';

export type KbFact = {
  id?: number;
  subject: string;
  standard_answer: string;
  aliases?: string;
  allow_rewrite?: number;
  version?: number;
  enabled?: number;
};

export type KbFaq = {
  id?: number;
  question: string;
  answer: string;
  aliases?: string;
  is_strict?: number;
  enabled?: number;
};

export type KbGuard = {
  id?: number;
  banned_word: string;
  replacement: string;
  enabled?: number;
};

export type KbData = {
  facts: KbFact[];
  faqs: KbFaq[];
  docs: any[];
  guards: KbGuard[];
  fallbacks: { id: number; content: string }[];
};

export type KbLog = {
  id: number;
  question: string;
  hit_type: string;
  hit_id?: number;
  hit_version?: number;
  reply: string;
  created_at: string;
};

export async function getKbAll(): Promise<{ data: KbData }> {
  return GET('/api/v1/kb/all');
}

export async function saveKbFact(fact: KbFact) {
  return POST('/api/v1/kb/fact/save', fact);
}

export async function deleteKbFact(id: number) {
  return POST('/api/v1/kb/fact/delete', { id });
}

export async function saveKbFaq(faq: KbFaq) {
  return POST('/api/v1/kb/faq/save', faq);
}

export async function importKbFaq(text: string) {
  return POST('/api/v1/kb/faq/import', { text });
}

export async function deleteKbFaq(id: number) {
  return POST('/api/v1/kb/faq/delete', { id });
}

export async function saveKbGuard(guard: KbGuard) {
  return POST('/api/v1/kb/guard/save', guard);
}

export async function deleteKbGuard(id: number) {
  return POST('/api/v1/kb/guard/delete', { id });
}

export async function saveKbFallbacks(text: string) {
  return POST('/api/v1/kb/fallback/save', { text });
}

export async function getKbLogs(limit = 100): Promise<{ data: KbLog[] }> {
  return GET('/api/v1/kb/logs', { limit });
}

export async function runKbSelftest(): Promise<{
  data: { question: string; answer: string; pass: boolean; reason: string }[];
}> {
  return POST('/api/v1/kb/selftest', {});
}
