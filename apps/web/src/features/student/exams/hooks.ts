import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import { getStudentExamSessions, getExamSessionDetail } from './api';

export function useStudentExamSessions() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.examSessions,
    queryFn: getStudentExamSessions,
    staleTime: 5 * 60 * 1000,
  });
}

export function useExamSessionDetail(publicId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.examDetail(publicId),
    queryFn: () => getExamSessionDetail(publicId!),
    enabled: !!publicId,
    staleTime: 5 * 60 * 1000,
  });
}
