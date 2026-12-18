import { buildBriefSaathiSystemInstruction } from '../src/assistant/knowledge.js';

declare const process: {
  env: Record<string, string | undefined>;
};

type ChatTurn = {
  role: 'user' | 'assistant';
  text: string;
};

type SaathiRequest = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
  body?: unknown;
};

type SaathiResponse = {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
};

type RateWindow = {
  startedAt: number;
  count: number;
};

export const MAX_CHAT_MESSAGE_LENGTH = 300;
export const MAX_HISTORY_MESSAGES = 12;
export const REQUEST_TIMEOUT_MS = 10_000;
export const MAX_REQUESTS_PER_MINUTE = 20;
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

const RATE_WINDOW_MS = 60_000;
const rateWindows = new Map<string, RateWindow>();

function sendJson(res: SaathiResponse, statusCode: number, payload: object): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function safeFailureCode(error: unknown): string {
  const cause = error instanceof Error ? asObject(error.cause) : null;
  const causeCode = cause?.code;
  if (typeof causeCode === 'string' && /^[A-Za-z0-9_]+$/.test(causeCode)) {
    return causeCode.slice(0, 48);
  }
  if (error instanceof Error && /^[A-Za-z0-9_]+$/.test(error.name)) {
    return error.name.slice(0, 48);
  }
  return 'UnknownError';
}

function parseBody(body: unknown): Record<string, unknown> | null {
  if (typeof body === 'string') {
    try {
      return asObject(JSON.parse(body) as unknown);
    } catch {
      return null;
    }
  }
  return asObject(body);
}

function readChatHistory(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-MAX_HISTORY_MESSAGES)
    .flatMap((turn): ChatTurn[] => {
      const item = asObject(turn);
      if (
        !item ||
        (item.role !== 'user' && item.role !== 'assistant') ||
        typeof item.text !== 'string' ||
        !item.text.trim()
      ) {
        return [];
      }
      return [{ role: item.role, text: item.text.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH) }];
    });
}

function clientIp(req: SaathiRequest): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return value?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip: string, now = Date.now()): boolean {
  for (const [knownIp, window] of rateWindows) {
    if (now - window.startedAt >= RATE_WINDOW_MS) rateWindows.delete(knownIp);
  }

  const current = rateWindows.get(ip);
  if (!current || now - current.startedAt >= RATE_WINDOW_MS) {
    rateWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  if (current.count >= MAX_REQUESTS_PER_MINUTE) return true;
  current.count += 1;
  return false;
}

export function resetSaathiRateLimitForTests(): void {
  rateWindows.clear();
}

export async function saathiHandler(
  req: SaathiRequest,
  res: SaathiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  const body = parseBody(req.body);
  if (!body || typeof body.message !== 'string') {
    sendJson(res, 400, { error: 'A chat message is required.' });
    return;
  }

  const message = body.message.trim();
  if (!message) {
    sendJson(res, 400, { error: 'A chat message is required.' });
    return;
  }
  if (message.length > MAX_CHAT_MESSAGE_LENGTH) {
    sendJson(res, 413, { error: 'Chat messages must be 300 characters or fewer.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 503, { error: 'Brief Saathi is not configured.' });
    return;
  }

  if (isRateLimited(clientIp(req))) {
    sendJson(res, 429, { error: 'Brief Saathi is temporarily rate-limited. Try again shortly.' });
    return;
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const contents = [
    ...readChatHistory(body.history).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildBriefSaathiSystemInstruction() }],
          },
          contents,
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 300,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      sendJson(res, 502, {
        error: 'Brief Saathi could not get a reply right now.',
        upstreamStatus: response.status,
      });
      return;
    }

    const data: unknown = await response.json();
    const result = asObject(data);
    const candidates = result && Array.isArray(result.candidates) ? result.candidates : [];
    const candidate = asObject(candidates[0]);
    const content = candidate && asObject(candidate.content);
    const parts = content && Array.isArray(content.parts) ? content.parts : [];
    const answer = parts
      .map((part) => asObject(part)?.text)
      .filter((text): text is string => typeof text === 'string')
      .join('\n')
      .trim();

    if (!answer) {
      sendJson(res, 502, { error: 'Brief Saathi returned an empty reply.' });
      return;
    }
    sendJson(res, 200, { answer });
  } catch (error) {
    if (controller.signal.aborted) {
      sendJson(res, 504, { error: 'Brief Saathi took too long to respond.' });
      return;
    }
    const failureCode = safeFailureCode(error);
    console.error('Brief Saathi Gemini request failed', { failureCode });
    sendJson(res, 502, {
      error: 'Brief Saathi could not get a reply right now.',
      failureCode,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export default saathiHandler;
