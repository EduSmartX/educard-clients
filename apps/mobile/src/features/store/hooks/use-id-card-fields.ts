/**
 * Extra ID card details on mobile: the school's own values (Store setup) and one
 * student's values (Edit Student). Saving refreshes the whole store cache, so card
 * previews and missing-detail lists update at once.
 */
import {
  QueryKeys,
  type IdCardFieldLevel,
  type IdCardValueEntry,
} from '@educard/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { idCardFieldApi } from '../api/store-api';

function useRefreshStore() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: QueryKeys.STORE.ALL });
}

/**
 * The fields that ID card product's designs print (its setup screen), or without
 * `product` those any approved design prints (Organization settings).
 */
export function useSchoolCardFields(
  level?: IdCardFieldLevel,
  product?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: QueryKeys.STORE.ID_CARD_FIELDS(level, product),
    queryFn: () => idCardFieldApi.fetchSchoolFields(level, product),
    select: response => response.data,
    enabled,
  });
}

export function useSaveSchoolCardValue() {
  const refresh = useRefreshStore();
  return useMutation({
    mutationFn: ({
      publicId,
      entry,
    }: {
      publicId: string;
      entry: IdCardValueEntry;
    }) => idCardFieldApi.saveSchoolValue(publicId, entry),
    onSuccess: refresh,
  });
}

export function useStudentCardValues(
  classId: string | undefined,
  studentId: string | undefined,
) {
  return useQuery({
    queryKey: QueryKeys.STORE.STUDENT_CARD_VALUES(studentId ?? ''),
    queryFn: () =>
      idCardFieldApi.fetchStudentValues(classId as string, studentId as string),
    select: response => response.data,
    enabled: Boolean(classId && studentId),
  });
}

export function useSaveStudentCardValues() {
  const refresh = useRefreshStore();
  return useMutation({
    mutationFn: ({
      classId,
      studentId,
      entries,
    }: {
      classId: string;
      studentId: string;
      entries: Record<string, IdCardValueEntry>;
    }) => idCardFieldApi.saveStudentValues(classId, studentId, entries),
    onSuccess: refresh,
  });
}

export function useRevokeStudentCardValue() {
  const refresh = useRefreshStore();
  return useMutation({
    mutationFn: ({
      classId,
      studentId,
      key,
    }: {
      classId: string;
      studentId: string;
      key: string;
    }) => idCardFieldApi.revokeStudentValue(classId, studentId, key),
    onSuccess: refresh,
  });
}
