/**
 * Download Template Utility
 * Downloads Excel files (templates, exports, class credentials) straight to disk, then
 * saves them to Downloads (Android) or shares them (iOS).
 */

import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';

import { downloadToFile, type DownloadRequest } from '@/api/download-to-file';
import { downloadCachePath } from '@/lib/download-cache';
import { ensureLegacyStorageWritePermission } from '@/lib/permissions';

interface DownloadResult {
  success: boolean;
  message: string;
  filePath?: string;
}

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Download an Excel file from the backend and save it to Downloads (Android) or share it
 * (iOS). A failed download throws (DownloadError carries the server's message); a failed
 * save returns `success: false`.
 */
export async function downloadAndSaveFile(
  request: DownloadRequest,
  fileName: string,
): Promise<DownloadResult> {
  const cachePath = await downloadToFile(
    request,
    await downloadCachePath(fileName),
  );
  return saveDownloadedFile(cachePath, fileName);
}

/**
 * Save a downloaded file to Downloads. On Android 10+ MediaStore is the only route there;
 * its native module reads `name`, though the shipped typings wrongly say `path`.
 */
async function saveDownloadedFile(
  cachePath: string,
  fileName: string,
): Promise<DownloadResult> {
  try {
    if (Platform.OS === 'android') {
      try {
        await ensureLegacyStorageWritePermission();
        await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
          {
            name: fileName,
            parentFolder: '',
            mimeType: XLSX_MIME,
          } as unknown as Parameters<
            typeof ReactNativeBlobUtil.MediaCollection.copyToMediaStore
          >[0],
          'Download',
          cachePath,
        );
        return {
          success: true,
          message: `Template saved to Downloads folder: ${fileName}`,
          filePath: `${RNFS.DownloadDirectoryPath}/${fileName}`,
        };
      } catch {
        // Fall through to the app's own folder so the file still lands locally.
      }

      try {
        const appDir = `${RNFS.ExternalDirectoryPath}/Downloads`;
        await RNFS.mkdir(appDir);
        const downloadPath = `${appDir}/${fileName}`;
        await RNFS.copyFile(cachePath, downloadPath);
        return {
          success: true,
          message: `Template saved to app storage: ${fileName}`,
          filePath: downloadPath,
        };
      } catch {
        return await shareFile(cachePath, fileName);
      }
    }

    return await shareFile(cachePath, fileName);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : 'Failed to download template',
    };
  }
}

async function shareFile(
  filePath: string,
  fileName: string,
): Promise<DownloadResult> {
  try {
    await Share.open({
      url: `file://${filePath}`,
      type: XLSX_MIME,
      title: `Save ${fileName}`,
      failOnCancel: false,
    });
    return {
      success: true,
      message:
        'Template shared successfully. Please save it to your preferred location.',
      filePath,
    };
  } catch {
    return {
      success: false,
      message: 'Sharing was cancelled or is not available',
    };
  }
}
