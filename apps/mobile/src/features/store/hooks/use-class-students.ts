import { fetchAllPages, type Student } from '@educard/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getStudents } from '@/features/students';

import { storeKeys } from './use-store';

/**
 * Every student of one class section (all pages; the API returns at most 100 per page),
 * with picker options. Nothing is fetched until a class is chosen.
 */
export function useClassStudents(classPublicId: string | undefined) {
  const query = useQuery({
    queryKey: storeKeys.classStudents(classPublicId),
    queryFn: () =>
      fetchAllPages((page, page_size) =>
        getStudents({
          class_id: classPublicId,
          page,
          page_size,
          embed_images: false,
        }),
      ),
    enabled: Boolean(classPublicId),
    staleTime: 2 * 60 * 1000,
  });

  const students: Student[] = useMemo(
    () => query.data?.data ?? [],
    [query.data],
  );
  const options = useMemo(
    () =>
      students.map(student => ({
        value: student.public_id,
        label: student.roll_number
          ? `${student.full_name} · Roll ${student.roll_number}`
          : student.full_name,
      })),
    [students],
  );
  return {
    students,
    options,
    total: query.data?.count ?? 0,
    isLoading: Boolean(classPublicId) && query.isLoading,
  };
}
