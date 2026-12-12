import { ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useBlobUrl } from '../../hooks/use-blob-url';

interface AuthedImageProps {
  /** API path of an image served behind auth (card render, design preview). */
  src: string | null;
  alt: string;
  className?: string;
}

/** An image from an authenticated endpoint, with loading and error states. */
export function AuthedImage({ src, alt, className }: Readonly<AuthedImageProps>) {
  const { url, isLoading, isError } = useBlobUrl(src);

  if (isLoading) {
    return <Skeleton className={cn('aspect-[1.586] w-full rounded-lg', className)} />;
  }
  if (isError || !url) {
    return (
      <div
        className={cn(
          'flex aspect-[1.586] w-full items-center justify-center rounded-lg border border-dashed text-slate-400',
          className
        )}
      >
        <ImageOff className="h-6 w-6" aria-label="Image unavailable" />
      </div>
    );
  }
  return <img src={url} alt={alt} className={cn('w-full rounded-lg', className)} />;
}
