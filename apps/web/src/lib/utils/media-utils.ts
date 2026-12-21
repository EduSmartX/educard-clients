/**
 * Media URL Utilities
 * Resolve relative media paths from the backend into full URLs.
 */

import { BACKEND_ORIGIN } from '@/constants/app-config';

/**
 * Convert a relative media path from the backend into a full URL.
 *
 * @param path - Relative path like "/media/attachments/org-xxx/..." or ""
 * @returns Full URL like "http://localhost:8000/media/attachments/org-xxx/..."
 *          or empty string if path is falsy
 *
 * @example
 * getMediaUrl("/media/attachments/org-abc/profiles/user-xyz/photo.jpg")
 * // => "http://localhost:8000/media/attachments/org-abc/profiles/user-xyz/photo.jpg"
 *
 * getMediaUrl("data:image/jpeg;base64,/9j/4AAQ...")
 * // => "data:image/jpeg;base64,/9j/4AAQ..." (returned as-is)
 */
export function getMediaUrl(path: string | null | undefined): string {
  if (!path) {
    return '';
  }

  // Already a full URL (e.g. GCS signed URL), a Base64 data URI (embed_images mode),
  // or a local preview of a file the user just picked.
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }

  return `${BACKEND_ORIGIN}${path}`;
}
