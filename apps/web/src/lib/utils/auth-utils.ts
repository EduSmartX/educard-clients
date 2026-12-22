/**
 * Authentication utility functions
 */

import type { UserRole } from '@/hooks/use-role';
import { USER_ROLES, USER_ROLES_UPPER } from '@/constants';
import { ROUTES } from '@/constants/app-config';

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

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  [USER_ROLES.ADMIN]: 'Administrator',
  [USER_ROLES.TEACHER]: 'Teacher',
  [USER_ROLES.STAFF]: 'Staff',
  [USER_ROLES.SCHOOL_STAFF]: 'School Staff',
  [USER_ROLES.STUDENT]: 'Student',
  [USER_ROLES.EDUCARD_ADMIN]: 'EduCard Admin',
  [USER_ROLES.EDUCARD_AGENT]: 'EduCard Agent',
  [USER_ROLES.EDUCARD_ENGINEER]: 'EduCard Engineer',
};

/**
 * Format a role string for display (e.g., "admin" → "Administrator", "teacher" → "Teacher")
 */
export function formatRole(role?: string | null): string {
  if (!role) {
    return 'User';
  }
  return ROLE_DISPLAY_NAMES[role.toLowerCase()] ?? role.charAt(0).toUpperCase() + role.slice(1);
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
    case USER_ROLES.STAFF:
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
 * Get the current user's role from localStorage
 * Returns uppercase role string for consistency
 */
export function getUserRole(): UserRole | null {
  try {
    // User is stored directly in 'user' key (not nested in 'auth')
    const userDataStr = localStorage.getItem('user');
    if (!userDataStr) {
      return null;
    }

    const userData = JSON.parse(userDataStr);
    const role = userData?.role;

    if (!role) {
      return null;
    }

    // Normalize to uppercase for consistency
    return role.toUpperCase() as UserRole;
  } catch {
    return null;
  }
}

/**
 * Check if the current user is an admin
 */
export function isAdminUser(): boolean {
  const role = getUserRole();
  return role === USER_ROLES_UPPER.ADMIN;
}

/**
 * Check if the current user is an employee (teacher or staff)
 */
export function isEmployeeUser(): boolean {
  return isEmployeeRoleUpper(getUserRole());
}

/** Teacher or school staff (the backend's employee endpoints accept both). */
function isEmployeeRoleUpper(role: string | null): boolean {
  return (
    role === USER_ROLES_UPPER.TEACHER ||
    role === USER_ROLES_UPPER.STAFF ||
    role === USER_ROLES_UPPER.SCHOOL_STAFF
  );
}

/**
 * Get the appropriate API base path based on user role
 * @param adminPath - The path for admin users
 * @param employeePath - The path for employee users
 */
export function getRoleBasedPath(adminPath: string, employeePath: string): string {
  const role = getUserRole();

  if (role === USER_ROLES_UPPER.ADMIN) {
    return adminPath;
  }

  if (isEmployeeRoleUpper(role)) {
    return employeePath;
  }

  // Default to employee path if role is unknown
  return employeePath;
}
