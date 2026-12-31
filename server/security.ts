import type { Request, Response, NextFunction } from 'express';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const MAX_CONTEXT_DOCS = 20;
const MAX_TEXT_FIELD_LEN = 200_000;
const MAX_TRANSCRIPT_LEN = 100_000;
const MAX_BASE64_LEN = 14_000_000;

function extractHostname(hostHeader: string): string | null {
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.startsWith('[')) {
    const close = trimmed.indexOf(']');
    if (close < 0) return null;
    const after = trimmed.slice(close + 1);
    if (after && !/^:\d+$/.test(after)) return null;
    return trimmed.slice(0, close + 1);
  }
  const colon = trimmed.indexOf(':');
  if (colon >= 0) {
    if (!/^\d+$/.test(trimmed.slice(colon + 1))) return null;
    return trimmed.slice(0, colon);
  }
  return trimmed;
}

export function isLoopbackHost(hostHeader: string | undefined): boolean {
  if (!hostHeader) return false;
  const hostname = extractHostname(hostHeader);
  return hostname !== null && LOOPBACK_HOSTS.has(hostname);
}

export function isLoopbackOrigin(originHeader: string | undefined): boolean {
  // Non-browser requests (e.g. curl/node tests) omit Origin; Host is still enforced.
  if (!originHeader) return true;
  if (originHeader === 'null') return false;
  try {
    const url = new URL(originHeader);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return LOOPBACK_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function loopbackGuard(req: Request, res: Response, next: NextFunction): void {
  const host = req.headers.host;
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  if (!isLoopbackHost(host) || !isLoopbackOrigin(origin)) {
    res.status(403).json({
      success: false,
      error: 'Forbidden: loopback access only.',
      code: 'FORBIDDEN_ORIGIN',
    });
    return;
  }
  next();
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateContextDocs(value: unknown): { ok: true; docs: unknown[] } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, docs: [] };
  if (!Array.isArray(value)) return { ok: false, error: 'contextDocs must be an array.' };
  if (value.length > MAX_CONTEXT_DOCS) {
    return { ok: false, error: `At most ${MAX_CONTEXT_DOCS} context documents are allowed.` };
  }
  for (const item of value) {
    if (!isPlainObject(item)) return { ok: false, error: 'Each context document must be an object.' };
    if (typeof item.name !== 'string' || !item.name.trim()) {
      return { ok: false, error: 'Each context document must have a name.' };
    }
    if (item.content !== undefined && (typeof item.content !== 'string' || item.content.length > MAX_TEXT_FIELD_LEN)) {
      return { ok: false, error: 'Context document content is invalid or too large.' };
    }
    if (item.base64Data !== undefined && (typeof item.base64Data !== 'string' || item.base64Data.length > MAX_BASE64_LEN)) {
      return { ok: false, error: 'Context document attachment is invalid or too large.' };
    }
  }
  return { ok: true, docs: value };
}

export function validateOptionalString(value: unknown, field: string, maxLen = MAX_TEXT_FIELD_LEN): string | null {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' || value.length > maxLen) return null;
  return value;
}

export function validateTranscript(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_TRANSCRIPT_LEN) return null;
  return value;
}
