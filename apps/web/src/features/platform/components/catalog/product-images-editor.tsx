import { ImagePlus, Star, Trash2, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { useObjectUrls } from '../../hooks/use-object-url';

interface SavedImage {
  id: string;
  url: string;
}

interface ProductImagesEditorProps {
  saved: SavedImage[];
  removed: string[];
  primary: string;
  newImages: File[];
  maxImages: number;
  /** False when the order is fixed elsewhere (ID cards: front and back always lead). */
  allowPrimary?: boolean;
  onToggleRemove: (id: string) => void;
  onPrimary: (id: string) => void;
  onAdd: (files: File[]) => void;
  onDropNew: (index: number) => void;
}

/**
 * Saved pictures (remove / make first) plus new uploads, all sent with one save. A removed picture
 * cannot be kept again once new pictures took its place, so the limit is never exceeded.
 */
export function ProductImagesEditor({
  saved,
  removed,
  primary,
  newImages,
  maxImages,
  allowPrimary = true,
  onToggleRemove,
  onPrimary,
  onAdd,
  onDropNew,
}: Readonly<ProductImagesEditorProps>) {
  const previews = useObjectUrls(newImages);

  const kept = saved.filter((image) => !removed.includes(image.id)).length;
  const room = Math.max(0, maxImages - kept - newImages.length);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {saved.map((image) => {
          const isRemoved = removed.includes(image.id);
          const isPrimary = allowPrimary && primary === image.id && !isRemoved;
          return (
            <div
              key={image.id}
              className={cn(
                'group relative overflow-hidden rounded-[8px] border border-slate-200 bg-slate-50',
                isPrimary && 'ring-2 ring-violet-500',
                isRemoved && 'opacity-40'
              )}
            >
              <img
                src={getMediaUrl(image.url)}
                alt=""
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-contain"
              />
              {isPrimary && (
                <span className="absolute top-2 left-2 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  First
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 p-1.5">
                {allowPrimary && !isRemoved && !isPrimary ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-white hover:bg-white/20"
                    aria-label="Show this picture first"
                    onClick={() => onPrimary(image.id)}
                  >
                    <Star className="h-4 w-4" />
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-white hover:bg-white/20"
                  aria-label={isRemoved ? 'Keep this picture' : 'Remove this picture'}
                  title={isRemoved && room === 0 ? `Already ${maxImages} pictures` : undefined}
                  disabled={isRemoved && room === 0}
                  onClick={() => onToggleRemove(image.id)}
                >
                  {isRemoved ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          );
        })}
        {previews.map((url, index) => (
          <div
            key={url}
            className="relative overflow-hidden rounded-[8px] border border-dashed border-emerald-300 bg-slate-50"
          >
            <img src={url} alt="" className="aspect-square w-full object-contain" />
            <span className="absolute top-2 left-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
              New
            </span>
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="absolute top-1.5 right-1.5 h-7 w-7"
              aria-label="Remove new picture"
              onClick={() => onDropNew(index)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {room > 0 && (
          <label
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const files = Array.from(event.dataTransfer.files ?? []).filter((file) =>
                file.type.startsWith('image/')
              );
              onAdd(files.slice(0, room));
            }}
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[8px] border-2 border-dashed border-slate-200 bg-gradient-to-br from-[#f8f7ff] to-teal-50/40 px-2 text-center text-slate-500 transition-colors hover:border-violet-300 hover:text-violet-700"
          >
            <span className="grid h-9 w-9 place-items-center rounded-[8px] bg-white text-violet-600 shadow-sm">
              <ImagePlus className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-2xs font-medium text-slate-700">Add pictures</span>
            <span className="text-3xs text-slate-400">Click or drop · {room} left</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(event) => {
                onAdd(Array.from(event.target.files ?? []).slice(0, room));
                event.target.value = '';
              }}
            />
          </label>
        )}
      </div>
      <p className="text-2xs text-slate-500">
        {allowPrimary
          ? `Up to ${maxImages} pictures. The starred one is shown first; schools see these until they upload their own.`
          : `Optional: up to ${maxImages} more pictures, shown after the front and back.`}
      </p>
    </div>
  );
}
