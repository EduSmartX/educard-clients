import { createHolidaysApi } from '@educard/shared';
import api from '../api';

const holidaysApi = createHolidaysApi(api);

export interface WorkingDayPolicy {
  public_id: string;
  sunday_off: boolean;
  saturday_off_pattern: string;
  effective_from: string; // YYYY-MM-DD
  effective_to: string | null; // YYYY-MM-DD or null
  created_at: string;
  updated_at: string;
}

export interface CreateWorkingDayPolicyPayload {
  sunday_off: boolean;
  saturday_off_pattern: string;
  effective_from: string;
  effective_to: string | null;
}

export interface UpdateWorkingDayPolicyPayload {
  sunday_off?: boolean;
  saturday_off_pattern?: string;
  effective_from?: string;
  effective_to?: string | null;
}

export interface WorkingDayPolicyResponse {
  success: boolean;
  message: string;
  data: WorkingDayPolicy[];
  code: number;
}

export interface SingleWorkingDayPolicyResponse {
  success: boolean;
  message: string;
  data: WorkingDayPolicy;
  code: number;
}

/**
 * Fetch all working day policies
 */
export async function getWorkingDayPolicies(): Promise<WorkingDayPolicy[]> {
  const body = await holidaysApi.policies<WorkingDayPolicyResponse>();
  return body.data;
}

/**
 * Fetch current working day policy (most recent one)
 */
export async function getCurrentWorkingDayPolicy(): Promise<WorkingDayPolicy | null> {
  try {
    const body = await holidaysApi.policies<WorkingDayPolicyResponse>();

    if (body.success && body.data.length > 0) {
      // Return the first one (they're ordered by -effective_from in backend)
      return body.data[0];
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Create new working day policy
 */
export async function createWorkingDayPolicy(
  payload: CreateWorkingDayPolicyPayload
): Promise<WorkingDayPolicy> {
  const body = await holidaysApi.createPolicy<SingleWorkingDayPolicyResponse>(payload);
  return body.data;
}

/**
 * Update existing working day policy
 */
export async function updateWorkingDayPolicy(
  publicId: string,
  payload: UpdateWorkingDayPolicyPayload
): Promise<WorkingDayPolicy> {
  const body = await holidaysApi.updatePolicy<SingleWorkingDayPolicyResponse>(publicId, payload);
  return body.data;
}

/**
 * Delete working day policy
 */
export async function deleteWorkingDayPolicy(publicId: string): Promise<void> {
  await holidaysApi.removePolicy(publicId);
}
