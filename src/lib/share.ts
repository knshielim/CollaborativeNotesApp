import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { sharePayloadSchema, type SharePayload } from './schema';

/** Encode a note into a URL-safe compressed string (no server involved). */
export function encodeShare(payload: SharePayload): string {
  return compressToEncodedURIComponent(JSON.stringify(payload));
}

export function decodeShare(encoded: string): SharePayload | null {
  try {
    const json = decompressFromEncodedURIComponent(encoded.trim());
    if (!json) return null;
    const parsed = sharePayloadSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function shareUrl(encoded: string, origin = typeof location !== 'undefined' ? location.origin + location.pathname : ''): string {
  return `${origin}#/s/${encoded}`;
}

/** Practical upper bound so links still paste into chat apps and browsers. */
export const SHARE_URL_SOFT_LIMIT = 32_000;
