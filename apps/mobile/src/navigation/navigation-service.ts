/**
 * Navigation service: exposes a navigation ref for imperative navigation
 * from non-component modules (e.g. the API client on forced logout).
 */

import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/**
 * Go back to the login stack. RootNavigator only mounts the "Auth" screen once the
 * auth store says signed out, and clearing the store already switches to it; reset
 * only when "Auth" is mounted (e.g. deep inside it), never at a navigator without it.
 */
export function resetToAuth(): void {
  if (!navigationRef.isReady()) {
    return;
  }
  if (navigationRef.getRootState()?.routeNames.includes('Auth')) {
    navigationRef.reset({ index: 0, routes: [{ name: 'Auth' }] });
  }
}
