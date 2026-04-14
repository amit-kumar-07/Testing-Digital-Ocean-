// ════════════════════════════════════════════════════════════
//  Resolve server-relative image URLs to full HTTP URLs
//  e.g. "/upload/abc.jpg" → "http://localhost:3000/api/v1/upload/abc.jpg"
// ════════════════════════════════════════════════════════════

import { apiClient } from '../services/api';

/**
 * Converts a server-relative path (e.g. `/upload/xxx.jpg`) into a full URL.
 * Returns the URL as-is if it's already absolute (http/https/file).
 * Returns null if the input is falsy.
 */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  // file:// and content:// are device-local temp paths (e.g. from image picker cache)
  // — they're NOT valid for display, so treat them as missing
  if (url.startsWith('file://') || url.startsWith('content://')) {
    return null;
  }
  if (url.startsWith('http')) {
    return url;
  }
  // Server-relative path like "/upload/abc.jpg"
  const base = apiClient.defaults.baseURL || '';
  return `${base}${url}`;
}
