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

export type SharedConfirmedItem = {
  id: string;
  text: string;
};

export type ConfirmationSharePayload = {
  v: 1;
  exp: number;
  title: string;
  items: SharedConfirmedItem[];
};

export const MAX_SHARE_LENGTH = 12_000;
const SHARE_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

function encodePayload(payload: SharePayload | ConfirmationSharePayload): string {
  const compressed = deflateSync(strToU8(JSON.stringify(payload)), { level: 9 });
  let binary = '';
  for (const byte of compressed) binary += String.fromCharCode(byte);
  if (typeof btoa !== 'function') throw new Error('This browser cannot create a share link.');
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodePayload(encoded: string): unknown {
  if (!encoded || encoded.length > MAX_SHARE_LENGTH) {
    throw new Error('This share link is too long or incomplete.');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('This share link is malformed.');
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
    return JSON.parse(json) as unknown;
  } catch (error) {
    if (error instanceof Error && /invalid|malformed|too long|expired/i.test(error.message)) {
      throw error;
    }
    throw new Error('This share link could not be opened.');
  }
}

function isUnexpiredVersionedPayload(
  payload: unknown
): payload is Record<string, unknown> & { v: 1; exp: number; title: string } {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const record = payload as Record<string, unknown>;
  return (
    record.v === 1 &&
    typeof record.title === 'string' &&
    typeof record.exp === 'number' &&
    record.exp >= Date.now()
  );
}

export function encodeSharePayload(title: string, questions: SharedQuestion[]): string {
  const payload: SharePayload = {
    v: 1,
    exp: Date.now() + SHARE_EXPIRY_MS,
    title,
    questions,
  };
  return encodePayload(payload);
}

export function decodeSharePayload(encoded: string): SharePayload {
  const payload = decodePayload(encoded);
  if (
    !isUnexpiredVersionedPayload(payload) ||
    !Array.isArray(payload.questions)
  ) {
    throw new Error('This answer link is invalid or has expired.');
  }
  if (
    payload.questions.length > 200 ||
    payload.questions.some(
      (question) =>
        !question ||
        typeof question !== 'object' ||
        typeof (question as SharedQuestion).id !== 'string' ||
        typeof (question as SharedQuestion).text !== 'string'
    )
  ) {
    throw new Error('This answer link is malformed.');
  }
  return payload as unknown as SharePayload;
}

export function encodeConfirmationPayload(
  title: string,
  items: SharedConfirmedItem[]
): string {
  if (
    !title.trim() ||
    title.length > 120 ||
    items.length === 0 ||
    items.length > 200 ||
    items.some(
      (item) =>
        !item.id ||
        item.id.length > 200 ||
        !item.text.trim() ||
        item.text.length > 2_000
    ) ||
    new Set(items.map((item) => item.id)).size !== items.length
  ) {
    throw new Error('This confirmation link contains invalid brief items.');
  }
  const encoded = encodePayload({
    v: 1,
    exp: Date.now() + SHARE_EXPIRY_MS,
    title,
    items,
  });
  if (encoded.length > MAX_SHARE_LENGTH) {
    throw new Error('This confirmation link is too large to share safely.');
  }
  return encoded;
}

export function decodeConfirmationPayload(encoded: string): ConfirmationSharePayload {
  const payload = decodePayload(encoded);
  if (
    !isUnexpiredVersionedPayload(payload) ||
    !Array.isArray(payload.items)
  ) {
    throw new Error('This confirmation link is invalid or has expired.');
  }
  if (
    payload.title.length > 120 ||
    payload.items.length === 0 ||
    payload.items.length > 200 ||
    payload.items.some(
      (item) =>
        !item ||
        typeof item !== 'object' ||
        typeof (item as SharedConfirmedItem).id !== 'string' ||
        !(item as SharedConfirmedItem).id ||
        (item as SharedConfirmedItem).id.length > 200 ||
        typeof (item as SharedConfirmedItem).text !== 'string' ||
        !(item as SharedConfirmedItem).text.trim() ||
        (item as SharedConfirmedItem).text.length > 2_000
    ) ||
    new Set(payload.items.map((item) => (item as SharedConfirmedItem).id)).size !==
      payload.items.length
  ) {
    throw new Error('This confirmation link is malformed.');
  }
  return payload as unknown as ConfirmationSharePayload;
}
