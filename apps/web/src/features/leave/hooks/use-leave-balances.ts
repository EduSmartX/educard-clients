/**
 * React Query Hooks for Leave Balances
 */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import type {
  ApiListResponse,
  ApiSingleResponse,
  LeaveBalance,
  LeaveBalanceQueryParams,
  LeaveBalanceSummary,
} from '../types';
import {
  fetchLeaveBalance,
  fetchMyLeaveBalances,
  fetchMyLeaveBalancesSummary,
  fetchUserLeaveBalances,
  fetchUserLeaveBalancesSummary,
} from '../api';

/**
 * Fetch leave balances for current user
 */
export function useMyLeaveBalances(
  params?: LeaveBalanceQueryParams
): UseQueryResult<ApiListResponse<LeaveBalance>> {
  return useQuery({
    queryKey: QUERY_KEYS.leave.myBalanceList(params),
    queryFn: () => fetchMyLeaveBalances(params),
  });
}

/**
 * Fetch leave balance summary for current user (dashboard)
 */
export function useMyLeaveBalancesSummary(): UseQueryResult<
  ApiSingleResponse<LeaveBalanceSummary[]>
> {
  return useQuery({
    queryKey: QUERY_KEYS.leave.myBalanceSummary,
    queryFn: fetchMyLeaveBalancesSummary,
    staleTime: 30000, // 30 seconds
    refetchOnMount: 'always',
  });
}

/**
 * Fetch leave balances for a specific user
 */
export function useUserLeaveBalances(
  userPublicId: string,
  params?: LeaveBalanceQueryParams
): UseQueryResult<ApiListResponse<LeaveBalance>> {
  return useQuery({
    queryKey: QUERY_KEYS.leave.userBalanceList(userPublicId, params),
    queryFn: () => fetchUserLeaveBalances(userPublicId, params),
    enabled: !!userPublicId,
  });
}

/**
 * Fetch leave balance summary for a specific user
 */
export function useUserLeaveBalancesSummary(
  userPublicId: string
): UseQueryResult<ApiSingleResponse<LeaveBalanceSummary[]>> {
  return useQuery({
    queryKey: QUERY_KEYS.leave.userBalanceSummary(userPublicId),
    queryFn: () => fetchUserLeaveBalancesSummary(userPublicId),
    enabled: !!userPublicId,
    staleTime: 30000, // 30 seconds
    refetchOnMount: 'always',
  });
}

/**
 * Fetch single leave balance by public_id
 */
export function useLeaveBalance(
  publicId?: string
): UseQueryResult<ApiSingleResponse<LeaveBalance>> {
  return useQuery({
    queryKey: QUERY_KEYS.leave.balance(publicId),
    queryFn: () => fetchLeaveBalance(publicId!),
    enabled: !!publicId,
  });
}
