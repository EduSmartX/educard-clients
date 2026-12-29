/**
 * Extra ID card details on the web: the school's own values (Store setup and
 * Organization settings) and one student's values (Student Edit and the ID card review
 * page). Saving refreshes the store cache, so card previews and missing-detail lists
 * update at once.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  QueryKeys,
  type ApiDetailResponse,
  type IdCardFieldLevel,
  type IdCardFieldValue,
  type IdCardValueEntry,
} from '@educard/shared';
import { idCardFieldApi } from '../api/store-api';

export function useRefreshStore() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: QueryKeys.STORE.ALL });
}

/**
 * School admins only: the fields that ID card product's designs print (its setup page),
 * or without `product` those any approved design prints (Organization settings).
 */
export function useSchoolCardFields(level?: IdCardFieldLevel, product?: string, enabled = true) {
  return useQuery({
    queryKey: QueryKeys.STORE.ID_CARD_FIELDS(level, product),
    queryFn: () => idCardFieldApi.fetchSchoolFields(level, product),
    select: (response) => response.data,
    enabled,
  });
}

/**
 * One school value. The saved field goes straight into every cached field list, so the
 * form shows it at once; the caller saves a batch, then refreshes the store once.
 */
export function useSaveSchoolCardValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ publicId, entry }: { publicId: string; entry: IdCardValueEntry }) =>
      idCardFieldApi.saveSchoolValue(publicId, entry),
    onSuccess: (response) => {
      const saved = response.data;
      queryClient.setQueriesData<ApiDetailResponse<IdCardFieldValue[]>>(
        { queryKey: QueryKeys.STORE.ID_CARD_FIELDS().slice(0, 2) },
        (current) =>
          current && {
            ...current,
            data: current.data.map((field) =>
              field.public_id === saved.public_id ? saved : field
            ),
          }
      );
    },
  });
}

export function useStudentCardValues(classId: string | undefined, studentId: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.STORE.STUDENT_CARD_VALUES(studentId ?? ''),
    queryFn: () => idCardFieldApi.fetchStudentValues(classId as string, studentId as string),
    select: (response) => response.data,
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
