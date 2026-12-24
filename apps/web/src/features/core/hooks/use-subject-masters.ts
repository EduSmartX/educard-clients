import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import { fetchSubjectMasters, type FetchSubjectMastersParams } from '../api/subject-masters-api';

export function useSubjectMasters(params: FetchSubjectMastersParams = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.subjects.masters(params),
    queryFn: () => fetchSubjectMasters(params),
  });
}
