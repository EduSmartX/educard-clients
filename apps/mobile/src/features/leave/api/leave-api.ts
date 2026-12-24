/**
 * Leave Management API
 * Types imported from @educard/shared for consistency
 */

import { createLeaveApi } from '@educard/shared';

import { apiClient } from '@/api/client';
import { safeDeleteVoid } from '@/api/shared-api-utils';

const leaveApi = createLeaveApi(apiClient);

// Re-export types from shared
export type { LeaveRequestStatus } from '@educard/shared';

// Types - keeping inline for backward compatibility but could be moved to shared
export interface LeaveAllocation {
  public_id: string;
  leave_type_id: number;
  leave_type_name: string;
  name: string | null;
  description: string | null;
  total_days: string;
  max_carry_forward_days: string;
  applies_to_all_roles: boolean;
  roles: string;
  role_ids?: number[];
  roles_details?: Array<{ id: number; name: string; code?: string }>;
  leave_type?: { id: number; name: string; code?: string } | null;
  effective_from: string | null;
  effective_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  public_id: string;
  user_public_id: string;
  user_name: string;
  user_role: string;
  organization_role: string | { code: string; name: string } | null;
  email: string;
  supervisor_name: string;
  supervisor_public_id: string;
  leave_balance_public_id: string;
  leave_type_code: string;
  leave_type_name: string;
  leave_name: string;
  start_date: string;
  end_date: string;
  number_of_days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  applied_at: string;
  attachment_url: string | null;
  attachment_name: string;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  review_comments: string;
  can_be_cancelled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiListResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination?: {
    count: number;
    page: number;
    page_size: number;
    total_pages: number;
    next: string | null;
    previous: string | null;
  };
}

export interface ApiDetailResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface LeaveAllocationQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  leave_type?: number;
  ordering?: string;
}

export interface LeaveReviewQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  ordering?: string;
  start_date__gte?: string;
  start_date__lte?: string;
  user?: string;
  user__name?: string;
}

// Leave Allocations API

/**
 * Get leave allocations (Admin view - full list with CRUD)
 */
export async function getLeaveAllocations(
  params?: LeaveAllocationQueryParams,
): Promise<ApiListResponse<LeaveAllocation>> {
  return leaveApi.allocations('admin', params);
}

/**
 * Get leave allocations for employee (read-only view)
 */
export async function getEmployeeLeaveAllocations(
  params?: LeaveAllocationQueryParams,
): Promise<ApiListResponse<LeaveAllocation>> {
  return leaveApi.allocations('employee', params);
}

export async function getLeaveAllocationById(
  publicId: string,
): Promise<ApiDetailResponse<LeaveAllocation>> {
  return leaveApi.allocation('admin', publicId);
}

export async function createLeaveAllocation(data: {
  leave_type: number;
  name: string;
  description?: string;
  total_days: string;
  max_carry_forward_days?: string;
  applies_to_all_roles?: boolean;
  roles?: number[];
  effective_from: string;
  effective_to?: string;
}): Promise<ApiDetailResponse<LeaveAllocation>> {
  return leaveApi.createAllocation(data);
}

export async function updateLeaveAllocation(
  publicId: string,
  data: Partial<{
    name: string;
    description: string;
    total_days: string;
    max_carry_forward_days: string;
    applies_to_all_roles: boolean;
    roles: number[];
    effective_from: string;
    effective_to: string;
  }>,
): Promise<ApiDetailResponse<LeaveAllocation>> {
  return leaveApi.updateAllocation(publicId, data);
}

export async function deleteLeaveAllocation(publicId: string): Promise<void> {
  return safeDeleteVoid(() => leaveApi.removeAllocation(publicId));
}

// Leave Approvals API

export async function getLeaveReviews(
  params?: LeaveReviewQueryParams,
): Promise<ApiListResponse<LeaveRequest>> {
  return leaveApi.reviews(params);
}

export async function getLeaveReviewById(
  publicId: string,
): Promise<ApiDetailResponse<LeaveRequest>> {
  return leaveApi.review(publicId);
}

/** A short-lived link to a reviewed request's attachment, as the server's reply body. */
export async function getLeaveReviewAttachment(
  publicId: string,
): Promise<{ data?: { url?: string }; url?: string }> {
  return leaveApi.reviewAttachment(publicId);
}

export async function approveLeaveRequest(
  publicId: string,
  data?: { review_comments?: string },
): Promise<ApiDetailResponse<LeaveRequest>> {
  return leaveApi.approve(publicId, data ?? {});
}

export async function rejectLeaveRequest(
  publicId: string,
  data?: { review_comments?: string },
): Promise<ApiDetailResponse<LeaveRequest>> {
  return leaveApi.reject(publicId, data ?? {});
}

// Leave Balance & Request API

export interface LeaveAllocationSimple {
  public_id: string;
  leave_type_name: string;
  leave_type_code: string;
  display_name: string;
  total_days: string;
  max_carry_forward_days: string;
  effective_from: string | null;
  effective_to: string | null;
}

export interface LeaveBalanceSummary {
  public_id: string;
  leave_allocation: LeaveAllocationSimple;
  leave_name: string;
  total_allocated: number;
  used: number;
  pending: number;
  available: number;
  carried_forward: number;
}

export interface CreateLeaveRequestPayload {
  leave_balance: string;
  start_date: string;
  end_date: string;
  number_of_days: number;
  reason: string;
}

export interface MyLeaveRequest extends LeaveRequest {
  can_be_cancelled: boolean;
}

export async function getMyLeaveBalances(): Promise<
  ApiDetailResponse<LeaveBalanceSummary[]>
> {
  return leaveApi.myBalanceSummary();
}

export async function getMyLeaveRequests(params?: {
  page?: number;
  page_size?: number;
  status?: string;
}): Promise<ApiListResponse<MyLeaveRequest>> {
  return leaveApi.myRequests(params);
}

export async function createLeaveRequest(
  data: CreateLeaveRequestPayload,
): Promise<ApiDetailResponse<LeaveRequest>> {
  return leaveApi.createRequest(data);
}

export async function cancelMyLeaveRequest(
  publicId: string,
): Promise<ApiDetailResponse<LeaveRequest>> {
  return leaveApi.cancelRequest(publicId);
}

export interface HolidayInfo {
  date: string;
  name?: string;
  description?: string;
  type: string;
}

export interface WorkingDaysCalculation {
  working_days: number;
  total_days: number;
  weekends?: number;
  holidays: HolidayInfo[];
  leave_days?: number;
}

export async function calculateWorkingDays(
  startDate: string,
  endDate: string,
): Promise<ApiDetailResponse<WorkingDaysCalculation>> {
  return leaveApi.calculateWorkingDays({
    start_date: startDate,
    end_date: endDate,
  });
}

// Leave Balance Management API (admin / class-teacher / supervisor)

export interface LeaveBalanceUser {
  public_id: string;
  first_name: string;
  last_name: string;
  email: string;
  full_name: string;
}

export interface LeaveBalanceAllocation {
  public_id: string;
  leave_type_name: string;
  leave_type_code: string;
  display_name: string;
  total_days: number | string;
  max_carry_forward_days: number | string;
  effective_from?: string | null;
  effective_to?: string | null;
}

export interface LeaveBalance {
  public_id: string;
  user: LeaveBalanceUser;
  leave_allocation: LeaveBalanceAllocation;
  leave_name: string;
  total_allocated: number;
  available: number;
  pending: number;
  used: number;
  carried_forward: number;
  created_at: string;
  updated_at: string;
  created_by_name?: string;
  updated_by_name?: string;
}

export interface UserLeaveBalancesResponse {
  message: string;
  data: {
    user: LeaveBalanceUser | null;
    balances: LeaveBalance[];
  };
}

export interface LeaveAllocationForUser {
  public_id: string;
  leave_type_name: string;
  leave_type_code: string;
  display_name: string;
  total_days: number | string;
  max_carry_forward_days: number | string;
}

export interface TeacherManagementContext {
  is_supervisor: boolean;
  subordinate_count: number;
  is_class_teacher: boolean;
  student_count: number;
  can_review_requests: boolean;
  can_manage_balances: boolean;
  can_manage_allocations: boolean;
  class_teacher_for?: {
    public_id: string;
    name: string;
    class_master?: string | null;
  }[];
}

export interface CreateLeaveBalancePayload {
  leave_allocation: string;
  total_allocated: number;
  user: string;
}

export interface UpdateLeaveBalancePayload {
  public_id: string;
  total_allocated: number;
  carried_forward: number;
}

export async function getTeacherManagementContext(): Promise<TeacherManagementContext> {
  const body = await leaveApi.managementContext<{
    data: TeacherManagementContext;
  }>();
  return body.data;
}

export async function getUserLeaveBalances(
  userId: string,
): Promise<UserLeaveBalancesResponse> {
  return leaveApi.userBalances(userId);
}

export async function getUserLeaveAllocations(
  userId: string,
): Promise<LeaveAllocationForUser[]> {
  const response = await leaveApi.allocations<
    { data?: LeaveAllocationForUser[] } | LeaveAllocationForUser[]
  >('employee', new URLSearchParams({ user_public_id: String(userId) }));
  const body = response as { data?: LeaveAllocationForUser[] };
  const data = Array.isArray(response) ? response : body.data;
  return Array.isArray(data) ? data : [];
}

export async function createLeaveBalance(
  payload: CreateLeaveBalancePayload,
): Promise<unknown> {
  return leaveApi.createBalance('employee', payload);
}

export async function updateLeaveBalance(
  payload: UpdateLeaveBalancePayload,
): Promise<unknown> {
  return leaveApi.updateBalance('employee', payload.public_id, {
    total_allocated: payload.total_allocated,
    carried_forward: payload.carried_forward,
  });
}

export async function deleteLeaveBalance(balanceId: string): Promise<void> {
  return safeDeleteVoid(() => leaveApi.removeBalance('employee', balanceId));
}
