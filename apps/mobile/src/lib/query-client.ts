/**
 * Query Client singleton
 * Exported separately to avoid circular dependencies
 */

import NetInfo from '@react-native-community/netinfo';
import { QueryClient, onlineManager } from '@tanstack/react-query';
import { retryTransientErrors } from '@educard/shared';

/**
 * The phone's connection state drives React Query's online state: the offline banner and
 * the API client read it, and stale screens refetch when the signal returns. Only a
 * definite "not connected" counts as offline; an unknown state counts as online.
 * networkMode 'always' keeps requests failing at once while offline (the API client
 * refuses them with an offline error) instead of waiting silently for the signal.
 */
onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(state => setOnline(state.isConnected !== false)),
);

// Create React Query client - singleton instance
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: retryTransientErrors(),
      networkMode: 'always',
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      networkMode: 'always',
    },
  },
});

export function getQueryClient(): QueryClient {
  return queryClient;
}

export function clearQueryCache(): void {
  queryClient.clear();
}
