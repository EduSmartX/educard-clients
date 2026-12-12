import { useQuery } from '@tanstack/react-query';
import { ImageOff } from 'lucide-react';
import { QueryKeys } from '@educard/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { fetchBlob } from '../../api';
import { useObjectUrl } from '../../hooks/use-object-url';

/**
 * Object URL for an image served behind auth (an <img src> cannot send the token).
 * The blob is cached by React Query; the URL is revoked when the component unmounts.
 */
function useBlobUrl(url: string | null | undefined) {
  const query = useQuery({
    queryKey: QueryKeys.PLATFORM.IMAGE(url ?? ''),
    queryFn: () => fetchBlob(url ?? ''),
    enabled: !!url,
    staleTime: 60_000,
  });
  return {
    url: useObjectUrl(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
  };
}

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
