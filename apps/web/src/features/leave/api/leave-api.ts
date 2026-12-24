/**
 * API Client for Leave Management, through the shared leave API
 */
import apiClient from '@/lib/api';
import { createLeaveApi } from '@educard/shared';
import type {
  ApiListResponse,
  ApiSingleResponse,
  CalculateWorkingDaysPayload,
  CancelLeaveRequestPayload,
  CreateLeaveRequestPayload,
  LeaveBalance,
  LeaveBalanceQueryParams,
  LeaveBalanceSummary,
  LeaveRequest,
  LeaveRequestQueryParams,
  UpdateLeaveRequestPayload,
  WorkingDaysCalculation,
} from '../types';

const leaveApi = createLeaveApi(apiClient);
const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

/**
 * Leave types, a user's leave allocations and the reviewer's management context, each
 * returned as the server's reply body.
 */
export function fetchLeaveTypes<T = unknown>(): Promise<T> {
  return leaveApi.leaveTypes<T>();
}

export function fetchUserLeaveAllocations<T = unknown>(userPublicId: string): Promise<T> {
  return leaveApi.allocations<T>('employee', { user_public_id: userPublicId });
}

export function fetchLeaveManagementContext<T = unknown>(): Promise<T> {
  return leaveApi.managementContext<T>();
}

// ===========================
// Leave Balance APIs (Employee/Teacher)
// ===========================

/**
 * Fetch leave balances for current user
 */
export async function fetchMyLeaveBalances(
  params?: LeaveBalanceQueryParams
): Promise<ApiListResponse<LeaveBalance>> {
  return leaveApi.balances('employee', params);
}

/**
 * Fetch leave balance summary for dashboard
 */
export async function fetchMyLeaveBalancesSummary(): Promise<
  ApiSingleResponse<LeaveBalanceSummary[]>
> {
  return leaveApi.myBalanceSummary();
}

/**
 * Fetch leave balances for a specific user (manageable by current user)
 */
export async function fetchUserLeaveBalances<T = ApiListResponse<LeaveBalance>>(
  userPublicId: string,
  params?: LeaveBalanceQueryParams
): Promise<T> {
  return leaveApi.userBalances<T>(userPublicId, params);
}

/**
 * Fetch leave balance summary for a specific user
 */
export async function fetchUserLeaveBalancesSummary(
  userPublicId: string
): Promise<ApiSingleResponse<LeaveBalanceSummary[]>> {
  return leaveApi.userBalances(userPublicId);
}

/**
 * Fetch single leave balance by public_id
 */
export async function fetchLeaveBalance(
  publicId: string
): Promise<ApiSingleResponse<LeaveBalance>> {
  return leaveApi.balance('employee', publicId);
}

// ===========================
// Leave Request APIs (All School Users)
// ===========================

/**
 * Fetch leave requests for current user
 */
export async function fetchMyLeaveRequests(
  params?: LeaveRequestQueryParams
): Promise<ApiListResponse<LeaveRequest>> {
  return leaveApi.myRequests(params);
}

/**
 * Fetch leave requests for a specific user (manageable by current user)
 */
export async function fetchUserLeaveRequests(
  userPublicId: string,
  params?: LeaveRequestQueryParams
): Promise<ApiListResponse<LeaveRequest>> {
  return leaveApi.myRequests({
    ...params,
    user: userPublicId,
  });
}

/**
 * Fetch single leave request by public_id
 */
export async function fetchLeaveRequest(
  publicId: string,
  isDeleted = false
): Promise<ApiSingleResponse<LeaveRequest>> {
  const params = isDeleted ? { is_deleted: 'true' } : {};
  return leaveApi.myRequest(publicId, params);
}

/**
 * Build FormData from leave request payload when an attachment is present.
 */
function buildFormData(data: CreateLeaveRequestPayload | UpdateLeaveRequestPayload): FormData {
  const formData = new FormData();

  for (const [key, value] of Object.entries(data)) {
    if (key === 'attachment') {
      if (value instanceof File) {
        formData.append('attachment', value);
      }
    } else if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  }

  return formData;
}

/**
 * Create a new leave request (supports optional file attachment via FormData)
 */
export async function createLeaveRequest(
  data: CreateLeaveRequestPayload
): Promise<ApiSingleResponse<LeaveRequest>> {
  const hasAttachment = data.attachment instanceof File;

  if (hasAttachment) {
    return leaveApi.createRequest(buildFormData(data), MULTIPART);
  }

  // No attachment — send as plain JSON (strip undefined attachment field)
  const { attachment: _attachment, ...jsonData } = data;
  return leaveApi.createRequest(jsonData);
}

/**
 * Update an existing leave request (supports optional file attachment via FormData)
 */
export async function updateLeaveRequest(
  publicId: string,
  data: UpdateLeaveRequestPayload
): Promise<ApiSingleResponse<LeaveRequest>> {
  const hasAttachment = data.attachment instanceof File;

  if (hasAttachment || data.remove_attachment) {
    return leaveApi.updateRequest(publicId, buildFormData(data), MULTIPART);
  }

  // No attachment changes — send as plain JSON
  const { attachment: _attachment, remove_attachment: _remove, ...jsonData } = data;
  return leaveApi.updateRequest(publicId, jsonData);
}

/**
 * Cancel a leave request
 */
export async function cancelLeaveRequest(
  publicId: string,
  data?: CancelLeaveRequestPayload
): Promise<ApiSingleResponse<LeaveRequest>> {
  return leaveApi.cancelRequest(publicId, data || {});
}

/**
 * Calculate working days for a date range
 */
export async function calculateWorkingDays(
  data: CalculateWorkingDaysPayload
): Promise<ApiSingleResponse<WorkingDaysCalculation>> {
  return leaveApi.calculateWorkingDays(data);
}

// ===========================
// Leave Review APIs (Employee/Teacher - Approve/Reject)
// ===========================

/**
 * Fetch leave requests for review (manageable users only)
 */
export async function fetchLeaveReviews<T = ApiListResponse<LeaveRequest>>(
  params?: LeaveRequestQueryParams | URLSearchParams
): Promise<T> {
  return leaveApi.reviews<T>(params);
}

/**
 * Fetch single leave request for review
 */
export async function fetchLeaveReview(publicId: string): Promise<ApiSingleResponse<LeaveRequest>> {
  return leaveApi.review(publicId);
}

/**
 * Approve a leave request
 */
export async function approveLeaveRequest(
  publicId: string,
  data?: { review_comments?: string }
): Promise<ApiSingleResponse<LeaveRequest>> {
  return leaveApi.approve(publicId, data || {});
}

/**
 * Reject a leave request
 */
export async function rejectLeaveRequest(
  publicId: string,
  data?: { review_comments?: string }
): Promise<ApiSingleResponse<LeaveRequest>> {
  return leaveApi.reject(publicId, data || {});
}

// ===========================
// Deprecated/Removed APIs
// ===========================

/**
 * @deprecated Delete operation not supported in backend
 * Use cancelLeaveRequest instead
 */
export function deleteLeaveRequest(_publicId: string): Promise<void> {
  return Promise.reject(new Error('Delete operation not supported. Use cancel instead.'));
}

/**
 * @deprecated Reactivate operation not implemented in backend
 */
export function reactivateLeaveRequest(
  _publicId: string
): Promise<ApiSingleResponse<LeaveRequest>> {
  return Promise.reject(new Error('Reactivate operation not implemented in backend.'));
}
