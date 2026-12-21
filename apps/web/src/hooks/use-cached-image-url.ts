import { useEffect, useState } from 'react';
import { getCachedImageUrl, imageCache } from '@/lib/utils/image-cache';

/**
 * The URL to show for a backend image: the cached copy once it is downloaded, the original
 * meanwhile (and when it cannot be cached). An image already in the cache shows at once.
 */
export function useCachedImageUrl(resolvedUrl: string): string {
  const [cachedUrl, setCachedUrl] = useState<string | null>(() =>
    resolvedUrl ? imageCache.get(resolvedUrl) : null
  );

  useEffect(() => {
    if (!resolvedUrl) {
      setCachedUrl(null);
      return;
    }
    let isMounted = true;
    void getCachedImageUrl(resolvedUrl).then((url) => {
      if (isMounted) {
        setCachedUrl(url);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [resolvedUrl]);

  return cachedUrl || resolvedUrl;
}
