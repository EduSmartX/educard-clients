/**
 * Links that come from the server (attachments, links typed by teachers, support links)
 * open only as web, phone or email links, so a link cannot launch another app through a
 * custom scheme. Shared by web (window.open) and mobile (Linking.openURL).
 */

const SAFE_LINK_SCHEMES = new Set(["https", "http", "tel", "mailto"]);
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/**
 * The link to open, or null when it must not be opened. A link without a scheme is
 * treated as a web address (a typed "www.example.com" opens as https), and a path that
 * starts with "/" stays relative to the app's own site.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  const scheme = SCHEME.exec(trimmed)?.[1]?.toLowerCase();
  if (!scheme) {
    return `https://${trimmed}`;
  }
  return SAFE_LINK_SCHEMES.has(scheme) ? trimmed : null;
}
