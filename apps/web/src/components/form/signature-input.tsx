/**
 * A signature for any form: drawn with a mouse, finger or stylus, typed in a
 * handwriting style, or an uploaded picture. A drawn or typed signature is sent as a
 * draft (the server makes the picture it stores); an upload is sent as the file. The
 * form decides when to save: this only reports the change.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Eraser, ImagePlus, PenLine, Type, Upload, X } from 'lucide-react';
import {
  createSignatureApi,
  getErrorMessage,
  SIGNATURE_LIMITS,
  SIGNATURE_MIN_STEP,
  SIGNATURE_MODE_LABELS,
  SIGNATURE_STYLES,
  signatureHasRoom,
  signatureStrokePath,
  type SignatureDraft,
  type SignatureInputMode,
  type SignatureStroke,
  type SignatureStyle,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import apiClient from '@/lib/api';
import { cn } from '@/lib/utils';

const signatureApi = createSignatureApi(apiClient);
const PICTURE_TYPES = 'image/png,image/jpeg,image/webp';
const PAD_HEIGHT = 160;
const INK = '#111827';
const PREVIEW_DELAY = 400;
const MODE_ICONS = { draw: PenLine, type: Type, upload: Upload } as const;

/** What the form saves: a draft, a file, or that the saved signature was removed. */
export interface SignatureChange {
  draft: SignatureDraft | null;
  file: File | null;
  cleared: boolean;
}

interface SignatureInputProps {
  /** The signature already saved, if any. */
  savedUrl?: string;
  onChange: (change: SignatureChange) => void;
  disabled?: boolean;
  /** Filled in when "Type" is first opened, e.g. the signer's name. */
  defaultName?: string;
  id?: string;
}

function DrawPad({
  disabled,
  onDraft,
}: Readonly<{ disabled?: boolean; onDraft: (draft: SignatureDraft | null) => void }>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<SignatureStroke[]>([]);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }
    const ratio = globalThis.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(PAD_HEIGHT * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, PAD_HEIGHT);
    context.strokeStyle = INK;
    context.lineWidth = 2.5;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const stroke of strokes.current) {
      context.stroke(new Path2D(signatureStrokePath(stroke)));
    }
  }, []);

  useEffect(() => {
    paint();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [paint]);

  const pointOf = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    return [
      Math.round((event.clientX - box.left) * 10) / 10,
      Math.round((event.clientY - box.top) * 10) / 10,
    ];
  };

  const report = () => {
    const canvas = canvasRef.current;
    onDraft(
      strokes.current.length && canvas
        ? {
            mode: 'draw',
            width: canvas.clientWidth,
            height: PAD_HEIGHT,
            strokes: strokes.current,
          }
        : null
    );
  };

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    if (disabled || !signatureHasRoom(strokes.current)) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    strokes.current = [...strokes.current, [pointOf(event)]];
    setEmpty(false);
    paint();
  };

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const stroke = strokes.current[strokes.current.length - 1];
    if (!drawing.current || !stroke || !signatureHasRoom(strokes.current)) {
      return;
    }
    const point = pointOf(event);
    const [lastX, lastY] = stroke[stroke.length - 1];
    if (Math.hypot(point[0] - lastX, point[1] - lastY) >= SIGNATURE_MIN_STEP) {
      stroke.push(point);
      paint();
    }
  };

  const end = () => {
    if (drawing.current) {
      drawing.current = false;
      report();
    }
  };

  const clear = () => {
    strokes.current = [];
    setEmpty(true);
    paint();
    onDraft(null);
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <canvas
          ref={canvasRef}
          className={cn(
            'block w-full touch-none rounded-md border border-dashed bg-white',
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair'
          )}
          style={{ height: PAD_HEIGHT }}
          aria-label="Signature pad: sign here"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        {empty && (
          <span className="text-muted-foreground pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs">
            Sign here
          </span>
        )}
        <span className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-slate-200" />
      </div>
      <Button type="button" variant="ghost" size="sm" disabled={disabled || empty} onClick={clear}>
        <Eraser className="mr-1 h-4 w-4" />
        Clear
      </Button>
    </div>
  );
}

function TypePad({
  disabled,
  defaultName,
  onDraft,
}: Readonly<{
  disabled?: boolean;
  defaultName?: string;
  onDraft: (draft: SignatureDraft | null) => void;
}>) {
  const [name, setName] = useState(defaultName ?? '');
  const [style, setStyle] = useState<SignatureStyle>('flowing');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const trimmed = name.trim();

  useEffect(() => {
    onDraft(trimmed ? { mode: 'type', text: trimmed, style } : null);
    if (!trimmed) {
      setPreview('');
      setError('');
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      signatureApi
        .preview({ mode: 'type', text: trimmed, style })
        .then((response) => {
          if (active) {
            setPreview(response.data.image);
            setError('');
          }
        })
        .catch((reason: unknown) => {
          if (active) {
            setPreview('');
            setError(getErrorMessage(reason));
          }
        });
    }, PREVIEW_DELAY);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // onDraft is the parent's setter; following it would re-send on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, style]);

  return (
    <div className="space-y-3">
      <Input
        value={name}
        maxLength={SIGNATURE_LIMITS.MAX_NAME_LENGTH}
        disabled={disabled}
        placeholder="Type the name to sign with"
        aria-label="Name to sign with"
        className="max-w-sm"
        onChange={(event) => setName(event.target.value)}
      />
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Handwriting style">
        {SIGNATURE_STYLES.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            role="radio"
            aria-checked={style === option.value}
            variant={style === option.value ? 'default' : 'outline'}
            disabled={disabled}
            onClick={() => setStyle(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <div className="flex h-24 items-center justify-center rounded-md border border-dashed bg-white px-4">
        {preview ? (
          <img src={preview} alt={`${trimmed} signature`} className="max-h-20 max-w-full" />
        ) : (
          <span className="text-muted-foreground text-xs">
            {trimmed ? 'Preparing preview…' : 'The signature appears here'}
          </span>
        )}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

function UploadPad({
  disabled,
  file,
  onFile,
}: Readonly<{ disabled?: boolean; file: File | null; onFile: (file: File | null) => void }>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex h-24 w-48 items-center justify-center rounded-md border border-dashed bg-white p-2">
        {preview ? (
          <img src={preview} alt="Chosen signature" className="max-h-20 max-w-full" />
        ) : (
          <span className="text-muted-foreground text-xs">No picture chosen</span>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={PICTURE_TYPES}
        className="hidden"
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
          event.target.value = '';
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus className="mr-1 h-4 w-4" />
        {file ? 'Choose another' : 'Choose picture'}
      </Button>
      <p className="text-muted-foreground w-full text-xs">
        PNG, JPEG or WebP, up to 5 MB. A white or clear background prints best.
      </p>
    </div>
  );
}

export function SignatureInput({
  savedUrl,
  onChange,
  disabled,
  defaultName,
  id,
}: Readonly<SignatureInputProps>) {
  const [mode, setMode] = useState<SignatureInputMode>('draw');
  const [file, setFile] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [editing, setEditing] = useState(!savedUrl);
  const showSaved = Boolean(savedUrl) && !removed && !editing;

  const send = (change: Partial<SignatureChange>) =>
    onChange({ draft: null, file: null, cleared: removed, ...change });

  const chooseMode = (next: SignatureInputMode) => {
    setMode(next);
    setFile(null);
    send({});
  };

  if (showSaved) {
    return (
      <div id={id} className="flex flex-wrap items-center gap-3">
        <div className="flex h-24 w-56 items-center justify-center rounded-md border bg-white p-2">
          <img src={savedUrl} alt="Saved signature" className="max-h-20 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => setEditing(true)}
          >
            <PenLine className="mr-1 h-4 w-4" />
            Sign again
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setRemoved(true);
              setEditing(true);
              onChange({ draft: null, file: null, cleared: true });
            }}
          >
            <X className="mr-1 h-4 w-4" />
            Remove
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div id={id} className="space-y-3 rounded-md border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bg-muted inline-flex rounded-md p-0.5" role="tablist">
          {(Object.keys(SIGNATURE_MODE_LABELS) as SignatureInputMode[]).map((option) => {
            const Icon = MODE_ICONS[option];
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={mode === option}
                disabled={disabled}
                className={cn(
                  'flex items-center gap-1.5 rounded px-3 py-1 text-sm font-medium',
                  mode === option ? 'bg-background shadow-sm' : 'text-muted-foreground'
                )}
                onClick={() => chooseMode(option)}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {SIGNATURE_MODE_LABELS[option]}
              </button>
            );
          })}
        </div>
        {savedUrl && !removed && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setEditing(false);
              setFile(null);
              send({});
            }}
          >
            Keep the saved signature
          </Button>
        )}
      </div>
      {mode === 'draw' && <DrawPad disabled={disabled} onDraft={(draft) => send({ draft })} />}
      {mode === 'type' && (
        <TypePad
          disabled={disabled}
          defaultName={defaultName}
          onDraft={(draft) => send({ draft })}
        />
      )}
      {mode === 'upload' && (
        <UploadPad
          disabled={disabled}
          file={file}
          onFile={(next) => {
            setFile(next);
            send({ file: next });
          }}
        />
      )}
    </div>
  );
}
