import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  QueryKeys,
  fetchAllPages,
  type StudentListItem,
  type StudentQueryParams,
} from '@educard/shared';
import { fetchStudents } from '@/features/students/api/students-api';

/**
 * Every student of one class section (all pages; the API returns at most 100 per page),
 * with picker options. Nothing is fetched until a class is chosen.
 */
export function useClassStudents(classPublicId: string | undefined) {
  const params: StudentQueryParams = {
    class_assigned__public_id: classPublicId,
    embed_images: false,
  };
  const query = useQuery({
    queryKey: QueryKeys.STUDENTS.LIST({ ...params, all_pages: true } as Record<string, unknown>),
    queryFn: () =>
      fetchAllPages((page, page_size) => fetchStudents({ ...params, page, page_size })),
    enabled: Boolean(classPublicId),
    staleTime: 2 * 60 * 1000,
  });

  const students: StudentListItem[] = useMemo(() => query.data?.data ?? [], [query.data]);
  const options = useMemo(
    () =>
      students.map((student) => ({
        value: student.public_id,
        label: student.roll_number
          ? `${student.full_name} · Roll ${student.roll_number}`
          : student.full_name,
      })),
    [students]
  );
  return {
    students,
    options,
    total: query.data?.count ?? 0,
    isLoading: Boolean(classPublicId) && query.isLoading,
  };
}
