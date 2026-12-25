/**
 * Whether a request may carry the user's token: only requests to the API's own server.
 *
 * A path ("/students/") is resolved against the API, so it qualifies. A full URL must have
 * exactly the API's scheme, host and port: a lookalike such as
 * "https://api.example.com.evil.net" or "https://api.example.com@evil.net" does not, and
 * neither does a protocol-relative "//host" or any other scheme. A relative `apiBaseUrl`
 * ("/api") means the API is on `pageOrigin`, the site's own origin.
 */

const ABSOLUTE_HTTP = /^(https?:)\/\/([^/?#]*)/i;
const OTHER_SCHEME_OR_HOST = /^([a-z][a-z\d+.-]*:|\/\/)/i;

function originOf(url: string): string | null {
  const match = ABSOLUTE_HTTP.exec(url.trim());
  return match ? `${match[1]}//${match[2]}`.toLowerCase() : null;
}

export function isApiRequest(
  url: string | undefined,
  apiBaseUrl: string,
  pageOrigin?: string,
): boolean {
  const target = (url ?? "").trim();
  const targetOrigin = originOf(target);
  if (targetOrigin === null) {
    return !OTHER_SCHEME_OR_HOST.test(target);
  }
  const apiOrigin = originOf(apiBaseUrl) ?? pageOrigin?.toLowerCase() ?? null;
  return targetOrigin === apiOrigin;
}
