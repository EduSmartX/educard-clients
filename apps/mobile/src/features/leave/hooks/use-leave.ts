/**
 * Leave Management Hooks
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import {
  handleMutationError,
  type MutationOptions,
} from '@/lib/mutation-utils';
import { useCriticalOperation } from '@/providers/critical-operation-context';
import { showToast } from '@/utils/toast';

import {
  getLeaveAllocations,
  getEmployeeLeaveAllocations,
  getLeaveAllocationById,
  createLeaveAllocation,
  updateLeaveAllocation,
  deleteLeaveAllocation,
  getLeaveReviews,
  getLeaveReviewById,
  approveLeaveRequest,
  rejectLeaveRequest,
  getMyLeaveBalances,
  getMyLeaveRequests,
  createLeaveRequest,
  cancelMyLeaveRequest,
  calculateWorkingDays,
  getTeacherManagementContext,
  getUserLeaveBalances,
  getUserLeaveAllocations,
  createLeaveBalance,
  updateLeaveBalance,
  deleteLeaveBalance,
  type LeaveAllocationQueryParams,
  type LeaveReviewQueryParams,
  type CreateLeaveRequestPayload,
} from '../api/leave-api';

// Query Keys

export const leaveKeys = {
  all: ['leave'] as const,
  allocations: () => [...leaveKeys.all, 'allocations'] as const,
  allocationsList: (params?: LeaveAllocationQueryParams) =>
    [...leaveKeys.allocations(), 'list', params] as const,
  employeeAllocationsList: (params?: LeaveAllocationQueryParams) =>
    [...leaveKeys.allocations(), 'employee-list', params] as const,
  allocationDetail: (id: string) =>
    [...leaveKeys.allocations(), 'detail', id] as const,
  leaveTypes: () => [...leaveKeys.all, 'leave-types'] as const,
  orgRoles: () => [...leaveKeys.all, 'org-roles'] as const,
  reviews: () => [...leaveKeys.all, 'reviews'] as const,
  reviewsList: (params?: LeaveReviewQueryParams) =>
    [...leaveKeys.reviews(), 'list', params] as const,
  reviewDetail: (id: string) => [...leaveKeys.reviews(), 'detail', id] as const,
  myBalances: () => [...leaveKeys.all, 'my-balances'] as const,
  myRequestsAll: () => [...leaveKeys.all, 'my-requests'] as const,
  myRequests: (params?: object) =>
    [...leaveKeys.myRequestsAll(), params] as const,
  managementContext: () => [...leaveKeys.all, 'management-context'] as const,
  userBalancesAll: () => [...leaveKeys.all, 'user-balances'] as const,
  userBalances: (userId?: string) =>
    [...leaveKeys.userBalancesAll(), userId] as const,
  userAllocations: (userId?: string) =>
    [...leaveKeys.all, 'user-allocations', userId] as const,
};

// Leave Allocations Hooks

/**
 * Admin hook - full CRUD access to allocations
 */
export function useLeaveAllocations(params?: LeaveAllocationQueryParams) {
  return useQuery({
    queryKey: leaveKeys.allocationsList(params),
    queryFn: () => getLeaveAllocations(params),
    staleTime: 30_000,
  });
}

/**
 * Employee hook - read-only access to allocations
 */
export function useEmployeeLeaveAllocations(
  params?: LeaveAllocationQueryParams,
) {
  return useQuery({
    queryKey: leaveKeys.employeeAllocationsList(params),
    queryFn: () => getEmployeeLeaveAllocations(params),
    staleTime: 30_000,
  });
}

export function useLeaveAllocationDetail(publicId: string) {
  return useQuery({
    queryKey: leaveKeys.allocationDetail(publicId),
    queryFn: () => getLeaveAllocationById(publicId),
    enabled: !!publicId,
  });
}

export function useCreateLeaveAllocation(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: createLeaveAllocation,
    onMutate: () => {
      beginCriticalOperation({
        title: 'Allocating leave',
        description: 'Applying leave balances for the selected users...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave allocation created successfully');
      void qc.invalidateQueries({ queryKey: leaveKeys.allocations() });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to create leave allocation',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useUpdateLeaveAllocation(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: ({
      publicId,
      data,
    }: {
      publicId: string;
      data: Parameters<typeof updateLeaveAllocation>[1];
    }) => updateLeaveAllocation(publicId, data),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Updating leave allocation',
        description: 'Recalculating leave balances for affected users...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave allocation updated successfully');
      void qc.invalidateQueries({ queryKey: leaveKeys.allocations() });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to update leave allocation',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useDeleteLeaveAllocation(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: deleteLeaveAllocation,
    onMutate: () => {
      beginCriticalOperation({
        title: 'Deleting leave allocation',
        description: 'Removing leave balances for affected users...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave allocation deleted successfully');
      void qc.invalidateQueries({ queryKey: leaveKeys.allocations() });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to delete leave allocation',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

// Leave Approvals Hooks

export function useLeaveReviews(params?: LeaveReviewQueryParams) {
  return useQuery({
    queryKey: leaveKeys.reviewsList(params),
    queryFn: () => getLeaveReviews(params),
    staleTime: 30_000,
  });
}

export function useLeaveReviewDetail(publicId: string) {
  return useQuery({
    queryKey: leaveKeys.reviewDetail(publicId),
    queryFn: () => getLeaveReviewById(publicId),
    enabled: !!publicId,
  });
}

export function useApproveLeave(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: ({
      publicId,
      data,
    }: {
      publicId: string;
      data?: { review_comments?: string };
    }) => approveLeaveRequest(publicId, data),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Approving leave',
        description: 'Updating leave balances and records...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave request approved successfully');
      void qc.invalidateQueries({ queryKey: leaveKeys.reviews() });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to approve leave request',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useRejectLeave(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: ({
      publicId,
      data,
    }: {
      publicId: string;
      data?: { review_comments?: string };
    }) => rejectLeaveRequest(publicId, data),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Rejecting leave',
        description: 'Updating the leave request status...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave request rejected');
      void qc.invalidateQueries({ queryKey: leaveKeys.reviews() });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to reject leave request',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

// My Leave Balances & Requests Hooks

export function useMyLeaveBalances() {
  return useQuery({
    queryKey: leaveKeys.myBalances(),
    queryFn: getMyLeaveBalances,
    staleTime: 60_000,
  });
}

export function useMyLeaveRequests(params?: {
  page?: number;
  page_size?: number;
  status?: string;
}) {
  return useQuery({
    queryKey: leaveKeys.myRequests(params),
    queryFn: () => getMyLeaveRequests(params),
    staleTime: 30_000,
  });
}

export function useCreateLeaveRequest(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: (data: CreateLeaveRequestPayload) => createLeaveRequest(data),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Submitting leave request',
        description: 'Validating balances and creating your request...',
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: leaveKeys.myRequestsAll(),
      });
      void qc.invalidateQueries({
        queryKey: leaveKeys.myBalances(),
      });
      showToast('success', 'Leave request submitted successfully');
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to submit leave request',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useCancelLeaveRequest(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: (publicId: string) => cancelMyLeaveRequest(publicId),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Cancelling leave request',
        description: 'Restoring leave balances...',
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: leaveKeys.myRequestsAll(),
      });
      void qc.invalidateQueries({
        queryKey: leaveKeys.myBalances(),
      });
      showToast('success', 'Leave request cancelled');
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to cancel leave request',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useCalculateWorkingDays() {
  return useMutation({
    mutationFn: ({
      startDate,
      endDate,
    }: {
      startDate: string;
      endDate: string;
    }) => calculateWorkingDays(startDate, endDate),
  });
}

// Leave Balance Management Hooks (admin / class-teacher / supervisor)

export function useTeacherManagementContext(enabled = true) {
  return useQuery({
    queryKey: leaveKeys.managementContext(),
    queryFn: getTeacherManagementContext,
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

export function useUserLeaveBalances(userId?: string) {
  return useQuery({
    queryKey: leaveKeys.userBalances(userId),
    queryFn: () => getUserLeaveBalances(userId as string),
    enabled: !!userId,
  });
}

export function useUserLeaveAllocations(userId?: string) {
  return useQuery({
    queryKey: leaveKeys.userAllocations(userId),
    queryFn: () => getUserLeaveAllocations(userId as string),
    enabled: !!userId,
  });
}

export function useCreateLeaveBalance(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: createLeaveBalance,
    onMutate: () => {
      beginCriticalOperation({
        title: 'Adding leave balance',
        description: 'Applying the leave balance for this user...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave balance added successfully');
      void qc.invalidateQueries({
        queryKey: leaveKeys.userBalancesAll(),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to add leave balance',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useUpdateLeaveBalance(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: updateLeaveBalance,
    onMutate: () => {
      beginCriticalOperation({
        title: 'Updating leave balance',
        description: 'Recalculating leave balances...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave balance updated successfully');
      void qc.invalidateQueries({
        queryKey: leaveKeys.userBalancesAll(),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to update leave balance',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}

export function useDeleteLeaveBalance(options?: MutationOptions) {
  const qc = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } =
    useCriticalOperation();
  return useMutation({
    mutationFn: deleteLeaveBalance,
    onMutate: () => {
      beginCriticalOperation({
        title: 'Deleting leave balance',
        description: 'Removing the leave balance...',
      });
    },
    onSuccess: () => {
      showToast('success', 'Leave balance deleted successfully');
      void qc.invalidateQueries({
        queryKey: leaveKeys.userBalancesAll(),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      handleMutationError(
        error,
        'Failed to delete leave balance',
        options?.onError,
      );
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
}
