import { useEffect, useState } from 'react';

/**
 * Preview URLs for picked files, revoked when the files change or the component unmounts.
 * Each URL is made by the same effect that revokes it, so a remount (Strict Mode, fast
 * refresh) gets fresh URLs instead of revoked ones.
 */
export function useObjectUrls(files: readonly Blob[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((file) => URL.createObjectURL(file));
    setUrls(next);
    return () => next.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  return urls;
}

/** Preview URL for one picked file (see useObjectUrls). */
export function useObjectUrl(file: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return undefined;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}
