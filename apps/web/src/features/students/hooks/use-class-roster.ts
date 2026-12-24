import { useQuery } from '@tanstack/react-query';
import { fetchAllPages } from '@educard/shared';
import { QueryKeys } from '@/constants';
import { fetchStudents } from '../api/students-api';
import type { StudentListItem } from '../types';

/** Every active student in a class, in roll-number order ("2" before "10"). */
async function fetchClassRoster(classId: string): Promise<StudentListItem[]> {
  const { data: students } = await fetchAllPages((page, page_size) =>
    fetchStudents({
      class_assigned__public_id: classId,
      embed_images: false,
      page,
      page_size,
    })
  );
  return students.sort(
    (a, b) =>
      a.roll_number.localeCompare(b.roll_number, undefined, { numeric: true }) ||
      a.full_name.localeCompare(b.full_name)
  );
}

export function useClassRoster(classId: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.STUDENTS.LIST({ roster: classId }),
    queryFn: () => fetchClassRoster(classId as string),
    enabled: Boolean(classId),
  });
}
