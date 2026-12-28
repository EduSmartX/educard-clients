/**
 * Write hooks for the EduCard platform console. The requests, what they refresh and the
 * toast rules come from @educard/shared, the same as the web console.
 */

import {
  platformMutationOptions,
  type PlatformMutation,
} from '@educard/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { showToast } from '@/utils/toast';

import { platformMutations as mutations } from '../api/platform-api';

const notify = {
  success: (message: string) => showToast('success', message),
  error: (message: string) => showToast('error', message),
};

function usePlatformMutation<TVariables, TResult extends { message: string }>(
  definition: PlatformMutation<TVariables, TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation(
    platformMutationOptions(
      definition,
      queryKey => void queryClient.invalidateQueries({ queryKey }),
      notify,
    ),
  );
}

// Schools
export const useApproveOrganization = () =>
  usePlatformMutation(mutations.approveOrganization);
export const useRejectOrganization = () =>
  usePlatformMutation(mutations.rejectOrganization);
export const useAssignAgent = () => usePlatformMutation(mutations.assignAgent);

// EduCard staff
export const useSaveStaff = () => usePlatformMutation(mutations.saveStaff);
export const useSetStaffActive = () =>
  usePlatformMutation(mutations.setStaffActive);
export const useResendStaffInvite = () =>
  usePlatformMutation(mutations.resendStaffInvite);
export const useDeleteStaff = () => usePlatformMutation(mutations.deleteStaff);
export const useRestoreStaff = () =>
  usePlatformMutation(mutations.restoreStaff);
/** Upload (file) or remove (null) the profile picture. */
export const useSaveStaffPhoto = () =>
  usePlatformMutation(mutations.saveStaffPhoto);

// Master data (EduCard admins)
export const useSaveMasterRecord = (key: string) =>
  usePlatformMutation(mutations.saveMasterRecord(key));
export const useDeleteMasterRecord = (key: string) =>
  usePlatformMutation(mutations.deleteMasterRecord(key));
export const useRestoreMasterRecord = (key: string) =>
  usePlatformMutation(mutations.restoreMasterRecord(key));

// Complaints
export const useUpdateFeedback = () =>
  usePlatformMutation(mutations.updateFeedback);

// Reviews
export const useApproveReview = () =>
  usePlatformMutation(mutations.approveReview);
export const useHideReview = () => usePlatformMutation(mutations.hideReview);

// Store: school design requests
export const useMoveDesignRequest = () =>
  usePlatformMutation(mutations.moveDesignRequest);

// Store: order desk
export const useOrderAction = (orderId: string) =>
  usePlatformMutation(mutations.orderAction(orderId));
export const useShipmentEvent = () =>
  usePlatformMutation(mutations.shipmentEvent);
export const useLineAction = (orderId: string, item: number) =>
  usePlatformMutation(mutations.lineAction(orderId, item));
