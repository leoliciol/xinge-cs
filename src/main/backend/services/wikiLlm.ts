import dns from 'dns';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore
}

function normalizeChatUrl(baseUrl: string): string {
  let base = (baseUrl || 'https://api.deepseek.com').trim();
  base = base.replace(/\/+$/, '');
  base = base.replace(/\/chat\/completions$/i, '');
  base = base.replace(/\/v1$/i, '');
  return `${base}/chat/completions`;
}

function maskError(error: unknown): string {
  let raw =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error || '未知错误');
  raw = raw.replace(/sk-[A-Za-z0-9_-]{6,}/g, 'sk-****');
  return raw.replace(/\s+/g, ' ').slice(0, 240);
}

export async function callDeepSeekJson(
  cfg: any,
  systemPrompt: string,
  userPrompt: string,
  options: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {},
): Promise<any> {
  const key = cfg?.key;
  const model = cfg?.model || 'deepseek-flash';
  const baseURL = cfg?.base_url || 'https://api.deepseek.com';
  if (!key) {
    throw new Error('Missing required API key');
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 30000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(normalizeChatUrl(baseURL), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 1024,
        stream: false,
        thinking: { type: 'disabled' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const raw = await response.text();
      let message = raw;
      try {
        message = JSON.parse(raw)?.error?.message || raw;
      } catch {
        // ignore
      }
      throw new Error(`DeepSeek HTTP ${response.status}: ${message}`);
    }

    const data: any = await response.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const cleaned = String(content)
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error(`模型返回非 JSON: ${cleaned.slice(0, 120)}`);
    }
  } catch (error) {
    throw new Error(maskError(error));
  } finally {
    clearTimeout(timer);
  }
}
