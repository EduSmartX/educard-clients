/**
 * Object URL for an image served behind auth (an <img src> cannot send the token).
 * The URL is cached by React Query and revoked when the component unmounts.
 */
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QueryKeys } from '@educard/shared';
import { fetchBlob } from '../api';

export function useBlobUrl(url: string | null | undefined) {
  const query = useQuery({
    queryKey: QueryKeys.PLATFORM.IMAGE(url ?? ''),
    queryFn: () => fetchBlob(url ?? ''),
    enabled: !!url,
    staleTime: 60_000,
  });
  const objectUrl = useMemo(
    () => (query.data ? URL.createObjectURL(query.data) : null),
    [query.data]
  );
  useEffect(
    () => () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    },
    [objectUrl]
  );
  return { url: objectUrl, isLoading: query.isLoading, isError: query.isError };
}
