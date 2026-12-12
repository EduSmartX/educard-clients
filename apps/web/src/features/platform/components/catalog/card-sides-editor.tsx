import { useEffect, useMemo } from 'react';
import { ImagePlus, RefreshCw, Undo2 } from 'lucide-react';
import type { PlatformCardImages, PlatformCardSide } from '@educard/shared';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { ConsoleButton as Button } from '../console';

const SIDES: { side: PlatformCardSide; label: string }[] = [
  { side: 'front', label: 'Front' },
  { side: 'back', label: 'Back' },
];

interface CardSidesEditorProps {
  saved: PlatformCardImages | undefined;
  picked: Record<PlatformCardSide, File | null>;
  onPick: (side: PlatformCardSide, file: File | null) => void;
}

/** The two required pictures of an ID card product. A new pick replaces the saved side. */
export function CardSidesEditor({ saved, picked, onPick }: Readonly<CardSidesEditorProps>) {
  const previews = useMemo(
    () => ({
      front: picked.front ? URL.createObjectURL(picked.front) : '',
      back: picked.back ? URL.createObjectURL(picked.back) : '',
    }),
    [picked.front, picked.back]
  );
  useEffect(
    () => () => Object.values(previews).forEach((url) => url && URL.revokeObjectURL(url)),
    [previews]
  );

  return (
    <div className="space-y-3">
      <div className="grid max-w-4xl gap-4 sm:grid-cols-2">
        {SIDES.map(({ side, label }) => {
          const savedUrl = saved?.[side]?.url ?? '';
          const url = previews[side] || (savedUrl ? getMediaUrl(savedUrl) : '');
          const isNew = Boolean(picked[side]);
          return (
            <div key={side} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">{label} *</span>
                {isNew && (
                  <span className="text-3xs rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                    New · saved with the product
                  </span>
                )}
              </div>
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const file = Array.from(event.dataTransfer.files ?? []).find((item) =>
                    item.type.startsWith('image/')
                  );
                  if (file) {
                    onPick(side, file);
                  }
                }}
                className={cn(
                  'relative flex aspect-[1.586] cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[8px] border-2 border-dashed text-center transition-colors',
                  url
                    ? 'border-slate-200 bg-slate-50 hover:border-violet-300'
                    : 'border-rose-200 bg-gradient-to-br from-[#f8f7ff] to-rose-50/40 text-slate-500 hover:border-violet-300 hover:text-violet-700'
                )}
              >
                {url ? (
                  <img
                    src={url}
                    alt={`${label} of the card`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <>
                    <span className="grid h-9 w-9 place-items-center rounded-[8px] bg-white text-violet-600 shadow-sm">
                      <ImagePlus className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="text-2xs font-medium text-slate-700">Add the {side}</span>
                    <span className="text-3xs text-slate-400">
                      Click or drop an image · required
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label={`${label} of the card`}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      onPick(side, file);
                    }
                    event.target.value = '';
                  }}
                />
              </label>
              {url && (
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="outline" className="cursor-pointer">
                    <label>
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Replace
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            onPick(side, file);
                          }
                          event.target.value = '';
                        }}
                      />
                    </label>
                  </Button>
                  {isNew && savedUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onPick(side, null)}
                    >
                      <Undo2 className="mr-1.5 h-3.5 w-3.5" /> Keep saved
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-2xs text-slate-500">
        Both sides are required. The ID card design for this product starts from these pictures, and
        schools see them in their store.
      </p>
    </div>
  );
}
