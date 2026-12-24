import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import {
  getLeaveBalance,
  getLeaveRequests,
  applyLeaveRequest,
  type ApplyLeavePayload,
} from './api';

export function useLeaveBalance() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.leaveBalance,
    queryFn: getLeaveBalance,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLeaveRequests() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.leaveRequests,
    queryFn: getLeaveRequests,
    staleTime: 5 * 60 * 1000,
  });
}

export function useApplyLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ApplyLeavePayload) => applyLeaveRequest(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentPortal.leaveAll });
    },
  });
}
