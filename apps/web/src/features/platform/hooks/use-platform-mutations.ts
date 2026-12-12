/**
 * Write hooks for the EduCard platform console. Each success toasts the backend's
 * message and refreshes the affected queries; errors toast the backend reason.
 */
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { QueryKeys, getErrorMessage, type EducardStaffPayload } from '@educard/shared';
import {
  approveOrganization,
  assignAgent,
  createMasterRecord,
  createStaff,
  deleteMasterRecord,
  rejectOrganization,
  resendStaffInvite,
  resetStaffPassword,
  restoreMasterRecord,
  saveStaffPhoto,
  setStaffActive,
  updateMasterRecord,
  updatePlatformFeedback,
  updateStaff,
  type MasterPayload,
} from '../api';

interface MessageResult {
  message: string;
}

/** Shared toast + invalidation wiring, so every mutation behaves the same way. */
function usePlatformMutation<TVariables, TResult extends MessageResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  invalidate: QueryKey[],
  fallbackError: string
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      toast.success(result.message);
      invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, fallbackError)),
  });
}

const ORGANIZATION_KEYS: QueryKey[] = [QueryKeys.PLATFORM.ALL];

export function useApproveOrganization() {
  return usePlatformMutation(
    ({ id, reason }: { id: string; reason: string }) => approveOrganization(id, reason),
    ORGANIZATION_KEYS,
    'Could not approve this organization'
  );
}

export function useRejectOrganization() {
  return usePlatformMutation(
    ({ id, reason }: { id: string; reason: string }) => rejectOrganization(id, reason),
    ORGANIZATION_KEYS,
    'Could not reject this organization'
  );
}

export function useAssignAgent() {
  return usePlatformMutation(
    ({ id, agent, territory }: { id: string; agent: string | null; territory?: string | null }) =>
      assignAgent(id, agent, territory),
    ORGANIZATION_KEYS,
    'Could not assign the agent'
  );
}

// Prefix keys: every filtered staff list refreshes.
const STAFF_KEYS: QueryKey[] = [['platform', 'staff']];

export function useSaveStaff() {
  return usePlatformMutation(
    ({ id, payload }: { id?: string; payload: EducardStaffPayload }) =>
      id ? updateStaff(id, payload) : createStaff(payload),
    STAFF_KEYS,
    'Could not save the staff member'
  );
}

export function useSetStaffActive() {
  return usePlatformMutation(
    ({ id, active }: { id: string; active: boolean }) => setStaffActive(id, active),
    STAFF_KEYS,
    'Could not change the account status'
  );
}

export function useResendStaffInvite() {
  return usePlatformMutation(
    (id: string) => resendStaffInvite(id),
    STAFF_KEYS,
    'Could not send the set-password email'
  );
}

/** Upload (file) or remove (null) the profile picture. */
export function useSaveStaffPhoto() {
  return usePlatformMutation(
    ({ id, photo }: { id: string; photo: File | null }) => saveStaffPhoto(id, photo),
    STAFF_KEYS,
    'Could not save the profile picture'
  );
}

export function useResetStaffPassword() {
  return usePlatformMutation(
    ({ id, password }: { id: string; password: string }) => resetStaffPassword(id, password),
    STAFF_KEYS,
    'Could not reset the password'
  );
}

// Editing the territory master also refreshes the territory pickers and filters.
const masterKeys = (key: string): QueryKey[] => [
  // The catalog key is a prefix of every master's keys, so this refreshes the record
  // counts on the summary cards as well as the lists.
  QueryKeys.PLATFORM.MASTERS,
  ...(key === 'territories' ? [QueryKeys.PLATFORM.TERRITORIES] : []),
];

export function useSaveMasterRecord(key: string) {
  return usePlatformMutation(
    ({ id, payload }: { id?: string; payload: MasterPayload }) =>
      id ? updateMasterRecord(key, id, payload) : createMasterRecord(key, payload),
    masterKeys(key),
    'Could not save the record'
  );
}

export function useDeleteMasterRecord(key: string) {
  return usePlatformMutation(
    (id: string) => deleteMasterRecord(key, id),
    masterKeys(key),
    'Could not delete the record'
  );
}

export function useRestoreMasterRecord(key: string) {
  return usePlatformMutation(
    (id: string) => restoreMasterRecord(key, id),
    masterKeys(key),
    'Could not restore the record'
  );
}

export function useUpdatePlatformFeedback() {
  return usePlatformMutation(
    ({
      id,
      ...payload
    }: {
      id: string;
      status?: string;
      admin_remarks?: string;
      assigned_to?: string;
      github_issue_url?: string;
    }) => updatePlatformFeedback(id, payload),
    [['platform', 'feedback'], QueryKeys.PLATFORM.DASHBOARD],
    'Could not update the ticket'
  );
}
