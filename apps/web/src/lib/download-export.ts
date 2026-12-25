import { API_CONFIG } from '@educard/shared';
import apiClient from '@/lib/api';
import { downloadFile } from '@/lib/utils';

/**
 * Download a list export built by the server: every row matching `params` (the page's
 * filters), not only the page on screen. Saved under the server's filename. A failure
 * is shown by the API client's error toast, so it is not raised again here.
 */
export async function downloadExport(
  url: string,
  params: object,
  fallbackName: string
): Promise<void> {
  try {
    const response = await apiClient.get<Blob>(url, {
      params,
      responseType: 'blob',
      timeout: API_CONFIG.HEAVY_TIMEOUT,
    });
    const disposition = String(response.headers['content-disposition'] ?? '');
    const match = /filename="([^"]+)"/.exec(disposition);
    downloadFile(response.data, match?.[1] ?? fallbackName);
  } catch {
    return;
  }
}
