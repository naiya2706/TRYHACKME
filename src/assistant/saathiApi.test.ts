import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GEMINI_MODEL,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_HISTORY_MESSAGES,
  MAX_REQUESTS_PER_MINUTE,
  resetSaathiRateLimitForTests,
  saathiHandler,
} from '../../api/saathi';
import { BRIEF_SAATHI_REFUSAL } from './knowledge';

type MockRequest = {
  method?: string;
  headers?: Record<string, string>;
  socket?: { remoteAddress?: string };
  body?: unknown;
};

function createResponse() {
  const headers: Record<string, string> = {};
  let responseBody = '';
  const response = {
    statusCode: 200,
    setHeader: (name: string, value: string) => {
      headers[name.toLowerCase()] = value;
    },
    end: (body?: string) => {
      responseBody = body ?? '';
    },
  };
  return {
    response,
    headers,
    json: () => JSON.parse(responseBody) as Record<string, unknown>,
  };
}

function request(message: string, extra: Partial<MockRequest> = {}): MockRequest {
  return {
    method: 'POST',
    headers: { 'x-forwarded-for': '203.0.113.12' },
    body: { message },
    ...extra,
  };
}

function mockGemini(answer: string, ok = true, status = 200) {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => ({
    ok,
    status,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: answer }] } }],
    }),
  }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  resetSaathiRateLimitForTests();
  vi.stubGlobal('process', {
    env: { GEMINI_API_KEY: 'unit-test-placeholder', GEMINI_MODEL: '' },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Brief Saathi server function', () => {
  it('calls Gemini with the FAQ, chat only, safe generation limits, and the API key header', async () => {
    const fetchMock = mockGemini('BriefReady turns client requests into quote-backed briefs.');
    const res = createResponse();
    await saathiHandler(
      request('What is BriefReady?', {
        body: {
          message: 'What is BriefReady?',
          history: [
            { role: 'user', text: 'How do I use the tutorial?' },
            { role: 'assistant', text: 'Use Replay tutorial in the header.' },
          ],
        },
      }),
      res.response
    );

    expect(res.response.statusCode).toBe(200);
    expect(res.json().answer).toBe('BriefReady turns client requests into quote-backed briefs.');
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toContain(`/models/${DEFAULT_GEMINI_MODEL}:generateContent`);
    expect(options?.headers).toMatchObject({ 'x-goog-api-key': 'unit-test-placeholder' });
    const body = JSON.parse(String(options?.body)) as {
      systemInstruction: { parts: Array<{ text: string }> };
      contents: Array<{ role: string; parts: Array<{ text: string }> }>;
      generationConfig: { temperature: number; maxOutputTokens: number };
    };
    expect(body.systemInstruction.parts[0].text).toContain('Grounding Guard');
    expect(body.systemInstruction.parts[0].text).toContain(BRIEF_SAATHI_REFUSAL);
    expect(body.contents.map((turn) => turn.parts[0].text)).toEqual([
      'How do I use the tutorial?',
      'Use Replay tutorial in the header.',
      'What is BriefReady?',
    ]);
    expect(body.generationConfig).toEqual({ temperature: 0.1, maxOutputTokens: 300 });
    expect(options?.signal).toBeInstanceOf(AbortSignal);
  });

  it('passes through the exact out-of-scope refusal from Gemini', async () => {
    mockGemini(BRIEF_SAATHI_REFUSAL);
    const res = createResponse();
    await saathiHandler(request('Tell me a joke.'), res.response);

    expect(res.response.statusCode).toBe(200);
    expect(res.json().answer).toBe(BRIEF_SAATHI_REFUSAL);
  });

  it('returns a clean error when Gemini responds unsuccessfully', async () => {
    const fetchMock = mockGemini('', false, 403);
    const res = createResponse();
    await saathiHandler(request('What is BriefReady?'), res.response);

    expect(res.response.statusCode).toBe(502);
    expect(res.json()).toEqual({
      error: 'Brief Saathi could not get a reply right now.',
      upstreamStatus: 403,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a safe network failure code without exposing request data', async () => {
    const fetchMock = vi.fn(async () => {
      const error = new TypeError('fetch failed', {
        cause: { code: 'ECONNRESET' },
      });
      throw error;
    });
    vi.stubGlobal('fetch', fetchMock);
    const res = createResponse();
    await saathiHandler(request('What is BriefReady?'), res.response);

    expect(res.response.statusCode).toBe(502);
    expect(res.json()).toEqual({
      error: 'Brief Saathi could not get a reply right now.',
      failureCode: 'ECONNRESET',
    });
  });

  it('rejects messages longer than 300 characters without calling Gemini', async () => {
    const fetchMock = mockGemini('should not be called');
    const res = createResponse();
    await saathiHandler(request('x'.repeat(MAX_CHAT_MESSAGE_LENGTH + 1)), res.response);

    expect(res.response.statusCode).toBe(413);
    expect(res.json().error).toMatch(/300 characters/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects methods other than POST', async () => {
    const fetchMock = mockGemini('should not be called');
    const res = createResponse();
    await saathiHandler(request('Hello', { method: 'GET' }), res.response);

    expect(res.response.statusCode).toBe(405);
    expect(res.headers.allow).toBe('POST');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns a clear configuration error when the API key is missing', async () => {
    vi.stubGlobal('process', { env: {} });
    const fetchMock = mockGemini('should not be called');
    const res = createResponse();
    await saathiHandler(request('What is BriefReady?'), res.response);

    expect(res.response.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: 'Brief Saathi is not configured.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects empty messages and trims history to the last six turns', async () => {
    const fetchMock = mockGemini('A short answer.');
    const empty = createResponse();
    await saathiHandler(request('   '), empty.response);
    expect(empty.response.statusCode).toBe(400);

    const turns = Array.from({ length: MAX_HISTORY_MESSAGES + 6 }, (_, index) => ({
      role: index % 2 === 0 ? 'user' : 'assistant',
      text: `Chat turn ${index}`,
    }));
    const res = createResponse();
    await saathiHandler(
      request('What is BriefReady?', { body: { message: 'What is BriefReady?', history: turns } }),
      res.response
    );
    const [, options] = fetchMock.mock.calls[0];
    const body = JSON.parse(String(options?.body)) as {
      contents: Array<{ parts: Array<{ text: string }> }>;
    };
    expect(body.contents).toHaveLength(MAX_HISTORY_MESSAGES + 1);
    expect(body.contents[0].parts[0].text).toBe('Chat turn 6');
  });

  it('times out Gemini requests after ten seconds', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<never>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const res = createResponse();
    const pending = saathiHandler(request('What is BriefReady?'), res.response);
    await vi.advanceTimersByTimeAsync(10_000);
    await pending;

    expect(res.response.statusCode).toBe(504);
    expect(res.json().error).toMatch(/too long/);
  });

  it('limits requests per IP in memory', async () => {
    const fetchMock = mockGemini('BriefReady is a project scoping tool.');
    let response: ReturnType<typeof createResponse> | undefined;
    for (let index = 0; index < MAX_REQUESTS_PER_MINUTE; index += 1) {
      response = createResponse();
      await saathiHandler(request('What is BriefReady?'), response.response);
      expect(response.response.statusCode).toBe(200);
    }
    response = createResponse();
    await saathiHandler(request('What is BriefReady?'), response.response);
    expect(response.response.statusCode).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(MAX_REQUESTS_PER_MINUTE);
  });
});
