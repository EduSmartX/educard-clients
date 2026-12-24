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

/** The last rendered picture and the side it shows. */
interface PreviewImage {
  url: string;
  side: CardSide;
}

export function useDesignPreview(
  draft: DesignDraft | null,
  designId: string | undefined,
  side: CardSide
) {
  const [image, setImage] = useState<PreviewImage | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const requestRef = useRef(0);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!draft) {
      return undefined;
    }
    const request = ++requestRef.current;
    const isCurrent = () => request === requestRef.current;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const blob = await previewDesign(designFormData(draft, { side, id: designId ?? '' }));
        if (!isCurrent()) {
          return;
        }
        const url = URL.createObjectURL(blob);
        if (urlRef.current) {
          URL.revokeObjectURL(urlRef.current);
        }
        urlRef.current = url;
        setImage({ url, side });
        setError('');
      } catch (error_) {
        const message = await blobErrorMessage(error_);
        if (isCurrent()) {
          setError(message);
        }
      } finally {
        if (isCurrent()) {
          setIsLoading(false);
        }
      }
    }, PREVIEW_DELAY_MS);
    // A request still in flight belongs to the old draft, so cleanup makes its answer ignored.
    return () => {
      window.clearTimeout(timer);
      requestRef.current += 1;
      setIsLoading(false);
    };
  }, [draft, designId, side]);

  useEffect(
    () => () => {
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    },
    []
  );

  return { image, error, isLoading };
}
