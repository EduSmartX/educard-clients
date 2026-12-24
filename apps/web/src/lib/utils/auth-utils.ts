/**
 * Authentication utility functions
 */

import type { UserRole } from '@/hooks/use-role';
import { USER_ROLE_LABELS, USER_ROLES } from '@/constants';
import { ROUTES } from '@/constants/app-config';
import { getSessionRole } from '@/lib/auth-session';

/**
 * The in-app path a user was sent to login from (`state.from`), if it is safe to return to.
 * SECURITY_NOTE: only same-app absolute paths; "//host" and URLs are refused.
 */
export function getReturnPath(state: unknown): string | null {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) {
    return null;
  }
  return from === ROUTES.AUTH.LOGIN ? null : from;
}

/**
 * Format a role string for display (e.g., "admin" → "Administrator", "teacher" → "Teacher")
 */
export function formatRole(role?: string | null): string {
  if (!role) {
    return 'User';
  }
  const labels: Record<string, string> = USER_ROLE_LABELS;
  return labels[role.toLowerCase()] ?? role.charAt(0).toUpperCase() + role.slice(1);
}

/**
 * Get the dashboard route for a given role.
 *
 * Students are routed to the dedicated Student Portal dashboard - there is no
 * Parent role or dedicated Student role UI; there is only the Student
 * role, whose accounts are logged into by parents/guardians on their
 * child's behalf.
 */
export function getDashboardRoute(role?: string | null): string {
  const normalizedRole = role?.toLowerCase();
  switch (normalizedRole) {
    case USER_ROLES.ADMIN:
      return ROUTES.ADMIN.DASHBOARD;
    case USER_ROLES.TEACHER:
    case USER_ROLES.SCHOOL_STAFF:
      return ROUTES.EMPLOYEE.DASHBOARD;
    case USER_ROLES.STUDENT:
      return ROUTES.STUDENT.DASHBOARD;
    case USER_ROLES.EDUCARD_ADMIN:
    case USER_ROLES.EDUCARD_AGENT:
      return ROUTES.PLATFORM.DASHBOARD;
    case USER_ROLES.EDUCARD_ENGINEER:
      // Engineers have no schools: they start on the complaints assigned to them.
      return ROUTES.PLATFORM.FEEDBACK;
    default:
      return '/';
  }
}

/**
 * Get the current user's role (uppercase for consistency)
 */
export function getUserRole(): UserRole | null {
  const role = getSessionRole();
  return role ? (role.toUpperCase() as UserRole) : null;
}

/**
 * Check if the current user is an admin
 */
export function isAdminUser(): boolean {
  const role = getUserRole();
  return role === USER_ROLES.ADMIN.toUpperCase();
}

/**
 * Check if the current user is an employee (teacher or staff)
 */
export function isEmployeeUser(): boolean {
  return isEmployeeRoleUpper(getUserRole());
}

/** Teacher or school staff (the backend's employee endpoints accept both). */
function isEmployeeRoleUpper(role: string | null): boolean {
  const lower = role?.toLowerCase();
  return lower === USER_ROLES.TEACHER || lower === USER_ROLES.SCHOOL_STAFF;
}

/**
 * Get the appropriate API base path based on user role
 * @param adminPath - The path for admin users
 * @param employeePath - The path for employee users
 */
export function getRoleBasedPath(adminPath: string, employeePath: string): string {
  const role = getUserRole();

  if (role === USER_ROLES.ADMIN.toUpperCase()) {
    return adminPath;
  }

  if (isEmployeeRoleUpper(role)) {
    return employeePath;
  }

  // Default to employee path if role is unknown
  return employeePath;
}
