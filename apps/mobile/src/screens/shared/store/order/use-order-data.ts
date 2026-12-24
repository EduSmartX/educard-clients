import {
  APPROVAL_STATUS,
  PRODUCT_KIND,
  type CatalogProduct,
} from '@educard/shared';
import { useMemo } from 'react';

import { useAllClasses } from '@/features/classes';
import { useBookSets, useClassStudents } from '@/features/store';

import type { Audience } from './order-rules';

/**
 * Classes (every page, so classes beyond the first 100 can be picked too), the approved
 * book sets and the chosen students for the order form.
 */
export function useOrderData(
  product: CatalogProduct,
  perStudent: boolean,
  classId: string,
  audience: Audience,
  pickedIds: string[],
) {
  const isBookSet = product.kind === PRODUCT_KIND.BOOK_SET;
  const { data: classesData } = useAllClasses();
  const sections = useMemo(() => classesData?.classes ?? [], [classesData]);
  const section = sections.find(item => item.public_id === classId);
  const { data: bookSetsResponse } = useBookSets(
    { status: APPROVAL_STATUS.APPROVED },
    isBookSet,
  );
  const bookSets = bookSetsResponse?.data ?? [];

  const classStudents = useClassStudents(
    perStudent && classId ? classId : undefined,
  );
  const chosenStudents = useMemo(
    () =>
      audience === 'all'
        ? classStudents.students
        : classStudents.students.filter(student =>
            pickedIds.includes(student.public_id),
          ),
    [audience, classStudents.students, pickedIds],
  );

  return {
    sections,
    section,
    bookSets,
    classStudents,
    chosenStudents,
    studentCount: chosenStudents.length,
  };
}
