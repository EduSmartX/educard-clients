/**
 * In-memory filter, search, page and scroll state per list screen (see useScreenFilters).
 * Kept apart from the hook so the auth store can clear it without importing the hook,
 * which reads the auth store.
 */

import { create } from 'zustand';

export interface ScreenState {
  filters: Record<string, unknown>;
  search: string;
  page: number;
  pageSize: number;
  scrollY: number;
}

interface FilterStoreState {
  screens: Record<string, ScreenState>;
  setScreenState: (screenKey: string, state: Partial<ScreenState>) => void;
  replaceScreenFilters: (
    screenKey: string,
    filters: Record<string, unknown>,
  ) => void;
  clearScreen: (screenKey: string) => void;
  clearAll: () => void;
}

function getDefaultScreenState(): ScreenState {
  return {
    filters: {},
    search: '',
    page: 1,
    pageSize: 20,
    scrollY: 0,
  };
}

export const useFilterStore = create<FilterStoreState>(set => ({
  screens: {},

  setScreenState: (screenKey, partial) =>
    set(state => ({
      screens: {
        ...state.screens,
        [screenKey]: {
          ...getDefaultScreenState(),
          ...state.screens[screenKey],
          ...partial,
          // Merge filters if provided
          filters: {
            ...state.screens[screenKey]?.filters,
            ...partial.filters,
          },
        },
      },
    })),

  clearScreen: screenKey =>
    set(state => {
      const rest = { ...state.screens };
      delete rest[screenKey];
      return { screens: rest };
    }),

  replaceScreenFilters: (screenKey, filters) =>
    set(state => ({
      screens: {
        ...state.screens,
        [screenKey]: {
          ...getDefaultScreenState(),
          ...state.screens[screenKey],
          filters,
          page: 1,
        },
      },
    })),

  clearAll: () => set({ screens: {} }),
}));

export function clearScreenFilters(): void {
  useFilterStore.getState().clearAll();
}
