import { strFromU8, strToU8, deflateSync, inflateSync } from 'fflate';

export type SharedQuestion = {
  id: string;
  text: string;
  priority: 'critical' | 'important' | 'nice' | 'clarify';
};

export type SharePayload = {
  v: 1;
  exp: number;
  title: string;
  questions: SharedQuestion[];
};

export const MAX_SHARE_LENGTH = 12_000;

export function encodeSharePayload(title: string, questions: SharedQuestion[]): string {
  const payload: SharePayload = {
    v: 1,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    title,
    questions,
  };
  const compressed = deflateSync(strToU8(JSON.stringify(payload)), { level: 9 });
  let binary = '';
  for (const byte of compressed) binary += String.fromCharCode(byte);
  if (typeof btoa !== 'function') throw new Error('This browser cannot create a share link.');
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeSharePayload(encoded: string): SharePayload {
  if (!encoded || encoded.length > MAX_SHARE_LENGTH) {
    throw new Error('This answer link is too long or incomplete.');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('This answer link is malformed.');
  }
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(
      Math.ceil(encoded.length / 4) * 4,
      '='
    );
    if (typeof atob !== 'function') throw new Error('This browser cannot open the share link.');
    const binary = atob(padded);
    const compressed = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const json = strFromU8(inflateSync(compressed));
    const payload = JSON.parse(json) as Partial<SharePayload>;
    if (
      payload.v !== 1 ||
      typeof payload.title !== 'string' ||
      !Array.isArray(payload.questions) ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      throw new Error('This answer link is invalid or has expired.');
    }
    if (
      payload.questions.length > 200 ||
      payload.questions.some(
        (question) =>
          !question ||
          typeof question.id !== 'string' ||
          typeof question.text !== 'string'
      )
    ) {
      throw new Error('This answer link is malformed.');
    }
    return payload as SharePayload;
  } catch (error) {
    if (error instanceof Error && /expired|invalid|malformed|too long/i.test(error.message)) {
      throw error;
    }
    throw new Error('This answer link could not be opened.');
  }
}
