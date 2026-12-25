/**
 * Download straight to a file on disk. react-native-blob-util streams the response in
 * native code, so large files do not freeze the screen or sit in JavaScript memory (the
 * old path read the whole file into an ArrayBuffer and converted it to Base64 in JS).
 */

import { isApiRequest } from '@educard/shared';
import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';

import { API_CONFIG } from '@/constants/config';

import { authHeaderFor, refreshAfterUnauthorized } from './client';

export interface DownloadRequest {
  /** An API path (`/students/...`) or a full URL. */
  url: string;
  method?: 'GET' | 'POST';
  params?: Record<string, string>;
  /** Sent as JSON. */
  body?: unknown;
}

/** An HTTP error from a download; `serverMessage` is the server's own text, if it sent one. */
export class DownloadError extends Error {
  constructor(
    readonly status: number,
    readonly serverMessage?: string,
  ) {
    super(serverMessage ?? `Download failed (${status}).`);
    this.name = 'DownloadError';
  }
}

const MAX_ERROR_BODY_BYTES = 64 * 1024;

/** The text without its trailing slashes, trimmed by a loop rather than a regex. */
function withoutTrailingSlashes(text: string): string {
  let end = text.length;
  while (end > 0 && text[end - 1] === '/') end -= 1;
  return text.slice(0, end);
}

function absoluteUrl(url: string, params?: Record<string, string>): string {
  const base = /^https?:\/\//i.test(url)
    ? url
    : `${withoutTrailingSlashes(API_CONFIG.BASE_URL)}${
        url.startsWith('/') ? '' : '/'
      }${url}`;
  const query = Object.entries(params ?? {})
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join('&');
  if (!query) return base;
  return `${base}${base.includes('?') ? '&' : '?'}${query}`;
}

async function fetchOnce(
  request: DownloadRequest,
  url: string,
  path: string,
): Promise<number> {
  const headers = await authHeaderFor(url);
  let body: string | undefined;
  if (request.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(request.body);
  }
  const response = await ReactNativeBlobUtil.config({
    path,
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  }).fetch(request.method ?? 'GET', url, headers, body);
  return response.info().status;
}

/** The server's `message` or `detail` from a small JSON error body saved at `path`. */
async function readServerMessage(path: string): Promise<string | undefined> {
  try {
    const { size } = await RNFS.stat(path);
    if (Number(size) > MAX_ERROR_BODY_BYTES) return undefined;
    const json = JSON.parse(await RNFS.readFile(path, 'utf8')) as {
      message?: string;
      detail?: string;
    };
    return json.message || json.detail || undefined;
  } catch {
    return undefined;
  }
}

/** Copy a local `file://` URL, or decode a `data:` URL, to `path`. */
async function copyLocal(url: string, path: string): Promise<void> {
  if (url.startsWith('file://')) {
    await RNFS.copyFile(decodeURI(url.slice('file://'.length)), path);
    return;
  }
  const comma = url.indexOf(',');
  const isBase64 = url.slice(0, comma).endsWith(';base64');
  const data = url.slice(comma + 1);
  await RNFS.writeFile(
    path,
    isBase64 ? data : decodeURIComponent(data),
    isBase64 ? 'base64' : 'utf8',
  );
}

/**
 * Save the response of `request` to `path` and return `path`. Backend URLs get the
 * signed-in user's token (refreshed once after a 401, as the API client does); other URLs,
 * such as signed storage links, get none. Throws DownloadError for a non-2xx response and
 * leaves no file behind.
 */
export async function downloadToFile(
  request: DownloadRequest,
  path: string,
): Promise<string> {
  if (request.url.startsWith('file://') || request.url.startsWith('data:')) {
    await copyLocal(request.url, path);
    return path;
  }
  const url = absoluteUrl(request.url, request.params);
  let status = await fetchOnce(request, url, path);
  if (
    status === 401 &&
    isApiRequest(url, API_CONFIG.BASE_URL) &&
    (await refreshAfterUnauthorized())
  ) {
    status = await fetchOnce(request, url, path);
  }
  if (status >= 200 && status < 300) {
    return path;
  }
  const message = await readServerMessage(path);
  await RNFS.unlink(path).catch(() => undefined);
  throw new DownloadError(status, message);
}
