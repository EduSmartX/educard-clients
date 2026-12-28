/**
 * Write hooks for the EduCard platform console. Each success toasts the backend's
 * message and refreshes the affected queries; errors toast the backend reason. The
 * requests, what they refresh and the toast rules come from @educard/shared, the same
 * as the mobile app.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createPlatformMutations,
  platformMutationOptions,
  type PlatformMutation,
} from '@educard/shared';
import { wasErrorToasted } from '@/lib/api';
import { platformApi, platformStoreApi } from '../api';

const mutations = createPlatformMutations(platformApi, platformStoreApi);

const notify = { success: toast.success, error: toast.error };

/** Shared toast + invalidation wiring, so every mutation behaves the same way. */
function usePlatformMutation<TVariables, TResult extends { message: string }>(
  definition: PlatformMutation<TVariables, TResult>
) {
  const queryClient = useQueryClient();
  const options = platformMutationOptions(
    definition,
    (queryKey) => void queryClient.invalidateQueries({ queryKey }),
    notify
  );
  return useMutation({
    ...options,
    // One toast per failure: skip errors the API interceptor already showed.
    onError: (error: unknown) => {
      if (!wasErrorToasted(error)) {
        options.onError(error);
      }
    },
  });
}

// Schools
export const useApproveOrganization = () => usePlatformMutation(mutations.approveOrganization);
export const useRejectOrganization = () => usePlatformMutation(mutations.rejectOrganization);
export const useAssignAgent = () => usePlatformMutation(mutations.assignAgent);

// School admins
export const useResendSchoolAdminInvite = () =>
  usePlatformMutation(mutations.resendSchoolAdminInvite);
export const useSignOutSchoolAdmin = () => usePlatformMutation(mutations.signOutSchoolAdmin);

// EduCard staff
export const useSaveStaff = () => usePlatformMutation(mutations.saveStaff);
export const useSetStaffActive = () => usePlatformMutation(mutations.setStaffActive);
export const useResendStaffInvite = () => usePlatformMutation(mutations.resendStaffInvite);
/** Upload (file) or remove (null) the profile picture. */
export const useSaveStaffPhoto = () => usePlatformMutation(mutations.saveStaffPhoto);
export const useResetStaffPassword = () => usePlatformMutation(mutations.resetStaffPassword);
/** Soft delete (restorable from the Deleted filter) and restore. */
export const useDeleteStaff = () => usePlatformMutation(mutations.deleteStaff);
export const useRestoreStaff = () => usePlatformMutation(mutations.restoreStaff);

// Master tables
export const useSaveMasterRecord = (key: string) =>
  usePlatformMutation(mutations.saveMasterRecord(key));
export const useDeleteMasterRecord = (key: string) =>
  usePlatformMutation(mutations.deleteMasterRecord(key));
export const useRestoreMasterRecord = (key: string) =>
  usePlatformMutation(mutations.restoreMasterRecord(key));

// Complaints
export const useUpdatePlatformFeedback = () => usePlatformMutation(mutations.updateFeedback);

// Reviews
export const useApproveReview = () => usePlatformMutation(mutations.approveReview);
export const useHideReview = () => usePlatformMutation(mutations.hideReview);

// Store: catalog
export const useSaveCategory = () => usePlatformMutation(mutations.saveCategory);
export const useDeleteCategory = () => usePlatformMutation(mutations.deleteCategory);
export const useSaveProduct = () => usePlatformMutation(mutations.saveProduct);
export const useDeleteProduct = () => usePlatformMutation(mutations.deleteProduct);
export const useSaveDesign = () => usePlatformMutation(mutations.saveDesign);
export const useDeleteDesign = () => usePlatformMutation(mutations.deleteDesign);
export const useSaveIdCardField = () => usePlatformMutation(mutations.saveIdCardField);
export const useDeleteIdCardField = () => usePlatformMutation(mutations.deleteIdCardField);
export const useMoveDesignRequest = () => usePlatformMutation(mutations.moveDesignRequest);

// Store: order desk
export const useOrderAction = (orderId: string) =>
  usePlatformMutation(mutations.orderAction(orderId));
export const useLineAction = (orderId: string, item: number) =>
  usePlatformMutation(mutations.lineAction(orderId, item));
export const useShipmentEvent = () => usePlatformMutation(mutations.shipmentEvent);
