/**
 * The app's private folder for downloaded files (attachments, templates, exports) before
 * they are opened, shared or saved. Each download gets its own sub-folder, so two files
 * with the same name never overwrite each other and each keeps its real name. The whole
 * folder is emptied when the signed-in user changes (logout, profile switch), so one
 * account's files are not left behind for the next.
 */

import RNFS from 'react-native-fs';

const DOWNLOAD_DIR = `${RNFS.CachesDirectoryPath}/educard-downloads`;

let downloadCount = 0;

/** A new path inside the download folder for `fileName`. */
export async function downloadCachePath(fileName: string): Promise<string> {
  downloadCount += 1;
  const dir = `${DOWNLOAD_DIR}/${Date.now()}-${downloadCount}`;
  await RNFS.mkdir(dir);
  return `${dir}/${fileName}`;
}

/** Delete every downloaded file (best effort). */
export async function clearDownloadCache(): Promise<void> {
  try {
    if (await RNFS.exists(DOWNLOAD_DIR)) {
      await RNFS.unlink(DOWNLOAD_DIR);
    }
  } catch {
    // Cleared again at the next user change; the OS also purges caches.
  }
}
