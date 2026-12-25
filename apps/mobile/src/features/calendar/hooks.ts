/**
 * Calendar React Query Hooks
 *
 * Uses shared hook factories with mobile-specific API implementation
 */

import {
  createUseNavigateWorkingDay,
  createUseWorkingDayInfo,
} from '@educard/shared';

import { navigateWorkingDay, getWorkingDayInfo } from './api';

export const useNavigateWorkingDay =
  createUseNavigateWorkingDay(navigateWorkingDay);
export const useWorkingDayInfo = createUseWorkingDayInfo(getWorkingDayInfo);

// Re-export query keys and types
export { calendarKeys } from '@educard/shared';
export type {
  WorkingDayInfo,
  WorkingDayNavigationResult,
  WorkingDayNavigationParams,
  WorkingDayInfoParams,
} from '@educard/shared';
