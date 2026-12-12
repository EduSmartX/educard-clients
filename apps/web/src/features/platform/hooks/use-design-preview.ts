/**
 * Live PNG preview of an ID card design as typed (saved or not), re-rendered a moment
 * after the admin stops editing.
 */
import { useEffect, useRef, useState } from 'react';
import { previewDesign } from '../api';
import { designFormData, type CardSide, type DesignDraft } from '../utils/design-form';

const PREVIEW_DELAY_MS = 800;
const PREVIEW_FAILED = 'Preview failed. Check the HTML.';

/** The backend answers a bad design with JSON inside the blob response. */
async function blobErrorMessage(error: unknown): Promise<string> {
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (data instanceof Blob) {
    try {
      const body = JSON.parse(await data.text()) as { message?: string };
      return body.message ?? PREVIEW_FAILED;
    } catch {
      return PREVIEW_FAILED;
    }
  }
  return PREVIEW_FAILED;
}

export function useDesignPreview(
  draft: DesignDraft | null,
  designId: string | undefined,
  side: CardSide
) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const requestRef = useRef(0);

  useEffect(() => {
    if (!draft) {
      return undefined;
    }
    const request = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const blob = await previewDesign(designFormData(draft, { side, id: designId ?? '' }));
        if (request === requestRef.current) {
          setUrl((previous) => {
            if (previous) {
              URL.revokeObjectURL(previous);
            }
            return URL.createObjectURL(blob);
          });
          setError('');
        }
      } catch (caught) {
        if (request === requestRef.current) {
          setError(await blobErrorMessage(caught));
        }
      } finally {
        if (request === requestRef.current) {
          setIsLoading(false);
        }
      }
    }, PREVIEW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [draft, designId, side]);

  useEffect(
    () => () => {
      setUrl((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
        return null;
      });
    },
    []
  );

  return { url, error, isLoading };
}
