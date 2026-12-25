/**
 * usePhotoCropper - the ID card crop step after a photo is taken or chosen.
 * `requestCrop(uri)` asks the server where the face is, opens the crop frame around it,
 * and resolves with the photo and the chosen crop, or null when cancelled. The photo is
 * uploaded uncut with the crop, and the server cuts it. Render `cropModal` once.
 */

import type { PhotoCrop } from '@educard/shared';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, Image } from 'react-native';

import type { FramedPhoto } from '@/components/common/FramedPhoto';
import {
  PhotoCropModal,
  type PhotoCropRequest,
} from '@/components/common/PhotoCropModal';
import { suggestPhotoCrop } from '@/features/core';

interface PendingCrop extends PhotoCropRequest {
  resolve: (photo: FramedPhoto | null) => void;
}

function imageSize(uri: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    Image.getSize(uri, (width, height) => resolve({ width, height }), reject);
  });
}

/** Requests are counted: a face lookup that finishes after a newer pick is dropped. */
export function usePhotoCropper(): {
  requestCrop: (uri: string) => Promise<FramedPhoto | null>;
  /** True while the server looks for the face, before the crop frame opens. */
  preparing: boolean;
  cropModal: ReactNode;
} {
  const [request, setRequest] = useState<PendingCrop | null>(null);
  const [preparing, setPreparing] = useState(false);
  const requestRef = useRef<PendingCrop | null>(null);
  const latestRef = useRef(0);

  const finish = useCallback((crop: PhotoCrop | null) => {
    const current = requestRef.current;
    if (!current) {
      return;
    }
    requestRef.current = null;
    setRequest(null);
    current.resolve(
      crop
        ? {
            uri: current.uri,
            width: current.width,
            height: current.height,
            crop,
          }
        : null,
    );
  }, []);

  useEffect(() => () => finish(null), [finish]);

  const requestCrop = useCallback(
    async (uri: string) => {
      const id = ++latestRef.current;
      setPreparing(true);
      let size: { width: number; height: number };
      let suggestion: Awaited<ReturnType<typeof suggestPhotoCrop>>;
      try {
        [size, suggestion] = await Promise.all([
          imageSize(uri),
          suggestPhotoCrop(uri),
        ]);
      } catch {
        if (id === latestRef.current) {
          setPreparing(false);
          Alert.alert(
            'Photo Unavailable',
            'This photo could not be opened. Please choose another one.',
          );
        }
        return null;
      }
      if (id !== latestRef.current) {
        return null;
      }
      setPreparing(false);
      finish(null);
      return new Promise<FramedPhoto | null>(resolve => {
        const next = { uri, ...size, ...suggestion, resolve };
        requestRef.current = next;
        setRequest(next);
      });
    },
    [finish],
  );

  const cropModal = <PhotoCropModal request={request} onDone={finish} />;

  return { requestCrop, preparing, cropModal };
}
