import { getErrorMessage } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';

import { DeletedDuplicateModal } from '@/components/common/DeletedDuplicateModal';
import { useDeletedDuplicateHandler } from '@/hooks/useDeletedDuplicateHandler';
import { useToast } from '@/lib/toast-context';
import {
  getDeletedDuplicateMessage,
  getDeletedRecordId,
  isDeletedDuplicateError,
} from '@/utils/deleted-duplicate';

interface MutationHandlers<TResult> {
  onSuccess: (result: TResult) => void;
  onError: (error: unknown) => void;
}

interface CreateMutation<TPayload, TResult> {
  mutate: (
    variables: { data: TPayload; forceCreate: boolean },
    handlers: MutationHandlers<TResult>,
  ) => void;
  isPending: boolean;
}

interface RestoreMutation<TRestore> {
  mutate: (variables: TRestore, handlers: MutationHandlers<unknown>) => void;
  isPending: boolean;
}

interface Options<TPayload, TResult, TRestore> {
  createMutation: CreateMutation<TPayload, TResult>;
  restoreMutation: RestoreMutation<TRestore>;
  /** The restore mutation's variables for a record id, when it is not the id itself. */
  restoreVariables?: (recordId: string) => TRestore;
  /** Toast after the deleted record is reactivated. */
  restoredMessage: string;
  /** Toast when reactivating fails and the server gives no message. */
  restoreFailedMessage: string;
  onCreated: (result: TResult) => void;
  /** A failed create that is not a deleted duplicate. */
  onCreateError: (error: unknown) => void;
}

/**
 * Create a record; when the server reports a deleted record with the same details,
 * offer to reactivate it or to create a new one anyway. Render `duplicateModal`.
 */
export function useCreateWithRestore<TPayload, TResult, TRestore = string>({
  createMutation,
  restoreMutation,
  restoreVariables,
  restoredMessage,
  restoreFailedMessage,
  onCreated,
  onCreateError,
}: Options<TPayload, TResult, TRestore>) {
  const navigation = useNavigation();
  const { showToast } = useToast();
  const duplicate = useDeletedDuplicateHandler<{
    payload: TPayload;
    deletedRecordId: string | null;
  }>();

  const submitCreate = useCallback(
    (payload: TPayload, forceCreate = false) => {
      createMutation.mutate(
        { data: payload, forceCreate },
        {
          onSuccess: result => {
            duplicate.closeDialog();
            onCreated(result);
          },
          onError: err => {
            if (isDeletedDuplicateError(err)) {
              duplicate.openDialog(getDeletedDuplicateMessage(err), {
                payload,
                deletedRecordId: getDeletedRecordId(err),
              });
              return;
            }
            onCreateError(err);
          },
        },
      );
    },
    [createMutation, duplicate, onCreated, onCreateError],
  );

  const reactivate = useCallback(() => {
    const recordId = duplicate.pendingData?.deletedRecordId;
    if (!recordId) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Could not find deleted record ID.',
      });
      return;
    }
    const variables = restoreVariables
      ? restoreVariables(recordId)
      : (recordId as TRestore);
    restoreMutation.mutate(variables, {
      onSuccess: () => {
        duplicate.closeDialog();
        showToast({
          type: 'success',
          title: 'Restored',
          message: restoredMessage,
        });
        navigation.goBack();
      },
      onError: error => {
        showToast({
          type: 'error',
          title: 'Error',
          message: getErrorMessage(error, restoreFailedMessage),
        });
      },
    });
  }, [
    duplicate,
    restoreMutation,
    restoreVariables,
    navigation,
    showToast,
    restoredMessage,
    restoreFailedMessage,
  ]);

  const createAnyway = useCallback(() => {
    const payload = duplicate.pendingData?.payload;
    if (payload) {
      duplicate.closeDialog();
      submitCreate(payload, true);
    }
  }, [duplicate, submitCreate]);

  const duplicateModal = (
    <DeletedDuplicateModal
      visible={duplicate.isOpen}
      message={duplicate.message}
      onReactivate={reactivate}
      onCreateNew={createAnyway}
      onCancel={duplicate.closeDialog}
      isLoading={restoreMutation.isPending || createMutation.isPending}
    />
  );

  return { submitCreate, duplicateModal };
}
