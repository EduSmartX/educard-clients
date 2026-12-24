import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import {
  getFeeSummary,
  getFeePayment,
  getFeePayments,
  getFeeComponents,
  requestOptIn,
  requestOptOut,
} from './api';

export function useFeeSummary() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.feeSummary,
    queryFn: getFeeSummary,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export function useFeePayments() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.feePayments,
    queryFn: getFeePayments,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

/** One payment by public id; idle when `publicId` is null. */
export function useFeePayment(publicId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.feePayment(publicId),
    queryFn: () => getFeePayment(publicId ?? ''),
    enabled: !!publicId,
  });
}

export function useFeeComponents() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.feeComponents,
    queryFn: getFeeComponents,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export function useOptOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, requestNote }: { publicId: string; requestNote: string }) =>
      requestOptOut(publicId, requestNote),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentPortal.feeAll });
    },
  });
}

export function useOptIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, requestNote }: { publicId: string; requestNote: string }) =>
      requestOptIn(publicId, requestNote),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.studentPortal.feeAll });
    },
  });
}
