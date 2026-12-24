import { useState } from 'react';
import { ImagePlus, Package, Trash2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { useObjectUrl } from '../../hooks/use-object-url';
import { ConsoleButton as Button, ToneBadge } from '../console';

interface BackgroundPickerProps {
  label: string;
  savedUrl: string;
  file: File | null;
  removed: boolean;
  /** The ID card product's picture for this side: used when the design has none of its own. */
  productUrl?: string;
  /** Card shape of the preview: 54 × 85.6 mm instead of 85.6 × 54 mm. */
  portrait?: boolean;
  onFile: (file: File | null) => void;
  onRemovedChange: (removed: boolean) => void;
}

/**
 * Artwork for one card side: click or drop to upload; keep, replace or go back to the
 * product's picture (applied on save).
 */
export function BackgroundPicker({
  label,
  savedUrl,
  file,
  removed,
  productUrl = '',
  portrait = false,
  onFile,
  onRemovedChange,
}: Readonly<BackgroundPickerProps>) {
  const picked = useObjectUrl(file);
  const own = removed ? '' : savedUrl;
  // Without its own picture the design starts from the product's (the backend does the same).
  const fromProduct = !picked && !own && Boolean(productUrl);
  const shown = picked ?? getMediaUrl(own || productUrl);
  const [dragging, setDragging] = useState(false);

  const take = (next: File | undefined) => {
    if (next?.type.startsWith('image/')) {
      onFile(next);
      onRemovedChange(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-700">{label}</p>
        {file && <ToneBadge tone="emerald">New · saved with the design</ToneBadge>}
        {!file && fromProduct && <ToneBadge tone="violet">From product</ToneBadge>}
        {!file && removed && !productUrl && <ToneBadge tone="rose">Removed on save</ToneBadge>}
      </div>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          take(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          'group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-[8px] border-2 border-dashed transition-colors',
          portrait ? 'mx-auto aspect-[0.63] max-w-[180px]' : 'aspect-[1.586] w-full',
          dragging && 'border-teal-400 bg-teal-50',
          !dragging && shown && 'border-slate-200 bg-slate-50 hover:border-violet-300',
          !dragging &&
            !shown &&
            'border-slate-200 bg-gradient-to-br from-[#f8f7ff] to-teal-50/40 hover:border-violet-300'
        )}
      >
        {shown ? (
          <>
            <img
              src={shown}
              alt={`${label} artwork`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain"
            />
            <span className="text-2xs absolute inset-0 flex items-center justify-center bg-slate-900/0 font-semibold text-white opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100">
              Click or drop to replace
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1.5 px-3 text-center text-slate-500">
            <span className="grid h-9 w-9 place-items-center rounded-[8px] bg-white text-violet-600 shadow-sm">
              <ImagePlus className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-2xs font-medium text-slate-700">
              Choose an ID card product, or upload an image
            </span>
            <span className="text-3xs text-slate-400">PNG or JPG, full card size</span>
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={`${label} artwork`}
          onChange={(event) => {
            take(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {file && (
          <Button type="button" variant="ghost" onClick={() => onFile(null)}>
            <Undo2 aria-hidden /> Undo
          </Button>
        )}
        {!file && savedUrl && productUrl && (
          <Button type="button" variant="ghost" onClick={() => onRemovedChange(!removed)}>
            {removed ? <Undo2 aria-hidden /> : <Package aria-hidden />}
            {removed ? 'Keep design image' : 'Use product picture'}
          </Button>
        )}
        {!file && savedUrl && !productUrl && (
          <Button
            type="button"
            variant="ghost"
            className={removed ? '' : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700'}
            onClick={() => onRemovedChange(!removed)}
          >
            {removed ? <Undo2 aria-hidden /> : <Trash2 aria-hidden />}
            {removed ? 'Keep image' : 'Remove image'}
          </Button>
        )}
      </div>
    </div>
  );
}
