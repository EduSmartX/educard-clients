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

// Complaints
export const useUpdateFeedback = () =>
  usePlatformMutation(mutations.updateFeedback);

// Store: order desk
export const useOrderAction = (orderId: string) =>
  usePlatformMutation(mutations.orderAction(orderId));
export const useShipmentEvent = () =>
  usePlatformMutation(mutations.shipmentEvent);
