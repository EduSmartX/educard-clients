/**
 * Web-only file helpers for the platform console: images, PDFs and downloads served
 * behind auth (an <img src> or link cannot send the token), fetched as blobs.
 */
import apiClient from '@/lib/api';

export async function fetchBlob(url: string): Promise<Blob> {
  const response = await apiClient.get(url, { responseType: 'blob' });
  return response.data;
}

/** Download an authenticated file (PDF, CSV, ZIP) under the server's filename. */
export async function downloadFile(url: string, fallbackName: string): Promise<void> {
  const response = await apiClient.get(url, { responseType: 'blob' });
  const disposition = String(response.headers['content-disposition'] ?? '');
  const match = /filename="([^"]+)"/.exec(disposition);
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(response.data as Blob);
  link.href = objectUrl;
  link.download = match?.[1] ?? fallbackName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Open an authenticated PDF in a new tab. The tab is opened straight away, inside the
 * click, so popup blockers allow it; the PDF is loaded into it once it has downloaded. The
 * object URL is released after a minute, giving the tab time to load.
 */
export async function openPdf(url: string): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) {
    tab.opener = null;
  }
  try {
    const blob = await fetchBlob(url);
    const objectUrl = URL.createObjectURL(blob);
    if (tab) {
      tab.location.href = objectUrl;
    } else {
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    }
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
