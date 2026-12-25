/**
 * ID card photo crop. `requestCrop(file)` asks the server where the face is, opens a
 * passport-size (7:9) frame around it (the photo can be moved and zoomed, the frame
 * resized from its corners), and resolves with the cropped JPEG, or null when cancelled.
 * Render `cropDialog` once in the component.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { AlertTriangle, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ID_PHOTO_ASPECT,
  ID_PHOTO_SAFE_CROP_PX,
  maxPhotoZoom,
  type PhotoCrop,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cropImage } from '@/lib/utils/image-compression';
import { suggestPhotoCrop } from '@/lib/utils/upload-profile-photo';

const MAX_ZOOM = 4;
// The frame never gets smaller than this on screen, so it stays easy to grab.
const MIN_FRAME_PX = 64;

interface CropRequest {
  file: File;
  url: string;
  crop: PhotoCrop | null;
  problem: string | null;
  resolve: (file: File | null) => void;
}

function toPercentages(crop: PhotoCrop): Area {
  return { x: crop.x * 100, y: crop.y * 100, width: crop.width * 100, height: crop.height * 100 };
}

interface Size {
  width: number;
  height: number;
}

/**
 * The frame's width limits on screen: from the smallest crop that still prints sharply to
 * the largest 7:9 box inside the photo. `scale` is screen pixels per photo pixel.
 */
function frameLimits(box: Size | null, photo: Size | null) {
  if (!box || !photo) {
    return null;
  }
  const scale = Math.min(1, box.width / photo.width, box.height / photo.height);
  const max = Math.min(photo.width * scale, photo.height * scale * ID_PHOTO_ASPECT);
  const min = Math.min(max, Math.max(MIN_FRAME_PX, ID_PHOTO_SAFE_CROP_PX * scale));
  return { scale, min, max };
}

const CORNERS = [
  { key: 'tl', x: -1, y: -1, cursor: 'cursor-nwse-resize' },
  { key: 'tr', x: 1, y: -1, cursor: 'cursor-nesw-resize' },
  { key: 'bl', x: -1, y: 1, cursor: 'cursor-nesw-resize' },
  { key: 'br', x: 1, y: 1, cursor: 'cursor-nwse-resize' },
] as const;

/**
 * The frame width is null until the user resizes it (the largest frame is used until then).
 * Zooming, and shrinking the frame, stop where the cut would be too small to print sharply:
 * the cut is the frame's width in photo pixels, divided by the zoom. The zoom is lowered a
 * render after the frame changes, because the cropper applies a new frame size only when
 * the zoom does not change in the same update.
 */
function CropEditor({
  request,
  onDone,
}: Readonly<{ request: CropRequest; onDone: (file: File | null) => void }>) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Size | null>(null);
  const [photo, setPhoto] = useState<Size | null>(null);
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [frameWidth, setFrameWidth] = useState<number | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = boxRef.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setBox({ width: entry.contentRect.width, height: entry.contentRect.height })
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const limits = useMemo(() => frameLimits(box, photo), [box, photo]);
  const width = limits
    ? Math.min(limits.max, Math.max(limits.min, frameWidth ?? limits.max))
    : null;
  const cropSize = useMemo(
    () => (width ? { width, height: width / ID_PHOTO_ASPECT } : undefined),
    [width]
  );
  const maxZoom = limits && width ? maxPhotoZoom(width / limits.scale, MAX_ZOOM) : MAX_ZOOM;

  useEffect(() => {
    setZoom((current) => Math.min(current, maxZoom));
  }, [maxZoom]);

  /** Corner drag: the frame stays centred, so its size follows the pointer's distance. */
  const resizeTo = (event: React.PointerEvent<HTMLButtonElement>) => {
    const element = boxRef.current;
    if (!element || !event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }
    const rect = element.getBoundingClientRect();
    const dx = Math.abs(event.clientX - (rect.left + rect.width / 2));
    const dy = Math.abs(event.clientY - (rect.top + rect.height / 2));
    setFrameWidth(2 * Math.max(dx, dy * ID_PHOTO_ASPECT));
  };

  const resizeByKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowUp: 8, ArrowRight: 8, ArrowDown: -8, ArrowLeft: -8 }[event.key];
    if (step && width) {
      event.preventDefault();
      setFrameWidth(width + step);
    }
  };

  const apply = async () => {
    if (!area) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      onDone(await cropImage(request.file, area));
    } catch {
      setError('This photo could not be cropped. Please choose another one.');
      setSaving(false);
    }
  };

  return (
    <>
      <div ref={boxRef} className="relative h-80 w-full overflow-hidden rounded-lg bg-slate-900">
        <Cropper
          image={request.url}
          crop={position}
          zoom={zoom}
          aspect={ID_PHOTO_ASPECT}
          cropSize={cropSize}
          maxZoom={maxZoom}
          showGrid
          objectFit="contain"
          disableAutomaticStylesInjection
          initialCroppedAreaPercentages={request.crop ? toPercentages(request.crop) : undefined}
          onMediaLoaded={({ naturalWidth, naturalHeight }) =>
            setPhoto({ width: naturalWidth, height: naturalHeight })
          }
          onCropChange={setPosition}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
        />
        {box && cropSize && limits && limits.min < limits.max
          ? CORNERS.map((corner) => (
              <button
                key={corner.key}
                type="button"
                aria-label="Resize the frame (arrow keys)"
                className={`absolute z-10 h-5 w-5 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white bg-violet-600 shadow ${corner.cursor}`}
                style={{
                  left: box.width / 2 + (corner.x * cropSize.width) / 2,
                  top: box.height / 2 + (corner.y * cropSize.height) / 2,
                }}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={resizeTo}
                onKeyDown={resizeByKey}
              />
            ))
          : null}
      </div>

      <div className="flex items-center gap-3">
        <ZoomOut className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
        <input
          type="range"
          min={1}
          max={maxZoom}
          step={0.01}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="accent-primary w-full"
          aria-label="Zoom"
        />
        <ZoomIn className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
      </div>

      {(error || request.problem) && (
        <p className="flex gap-2 rounded-md bg-amber-50 p-2.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            {error ??
              `${request.problem} Frame just one face, or choose another photo if it still fails.`}
          </span>
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onDone(null)} disabled={saving}>
          Cancel
        </Button>
        <Button type="button" onClick={() => void apply()} disabled={!area || saving}>
          {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          Use photo
        </Button>
      </DialogFooter>
    </>
  );
}

/** Requests are counted, so a face lookup that finishes after a newer pick is dropped. */
export function usePhotoCropper(): {
  requestCrop: (file: File) => Promise<File | null>;
  /** True while the server looks for the face, before the crop frame opens. */
  preparing: boolean;
  cropDialog: ReactNode;
} {
  const [request, setRequest] = useState<CropRequest | null>(null);
  const [preparing, setPreparing] = useState(false);
  const requestRef = useRef<CropRequest | null>(null);
  const latestRef = useRef(0);

  const finish = useCallback((file: File | null) => {
    const current = requestRef.current;
    if (!current) {
      return;
    }
    requestRef.current = null;
    URL.revokeObjectURL(current.url);
    setRequest(null);
    current.resolve(file);
  }, []);

  useEffect(() => () => finish(null), [finish]);

  const requestCrop = useCallback(
    async (file: File) => {
      const id = ++latestRef.current;
      setPreparing(true);
      const suggestion = await suggestPhotoCrop(file);
      if (id !== latestRef.current) {
        return null;
      }
      setPreparing(false);
      finish(null);
      return new Promise<File | null>((resolve) => {
        const next = { file, url: URL.createObjectURL(file), ...suggestion, resolve };
        requestRef.current = next;
        setRequest(next);
      });
    },
    [finish]
  );

  const cropDialog = (
    <Dialog open={request !== null} onOpenChange={(open) => !open && finish(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crop the photo</DialogTitle>
          <DialogDescription>
            Drag the photo, zoom, or drag the frame&apos;s corners so the face fills the frame, with
            a little space above the head. The school&apos;s ID card background is added when the
            photo is saved.
          </DialogDescription>
        </DialogHeader>
        {request && <CropEditor key={request.url} request={request} onDone={finish} />}
      </DialogContent>
    </Dialog>
  );

  return { requestCrop, preparing, cropDialog };
}
