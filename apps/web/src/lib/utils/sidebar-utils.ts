/**
 * Utility to get sidebar configuration based on user role
 */

import { hasRouteRole, USER_ROLES } from '@educard/shared';
import type { SidebarSection } from '@/components/layout/dashboard-sidebar';
import { adminSidebarConfig } from '@/features/admin/config/sidebar-config';
import { employeeSidebarConfig } from '@/features/employee/config/sidebar-config';
import {
  platformAdminSidebarConfig,
  platformAgentSidebarConfig,
  platformEngineerSidebarConfig,
} from '@/features/platform/config/sidebar-config';
import { studentSidebarConfig } from '@/features/student/config/sidebar-config';
import { getSessionRole } from '@/lib/auth-session';

/**
 * The menu for the stored role. A missing or unknown role gets no menu, never the admin one.
 * Items limited to other roles are dropped, so the menu never links a page that turns this role away.
 */
export function getSidebarConfig(): SidebarSection[] {
  const role = getSessionRole();
  if (!role) {
    return [];
  }
  return menuForRole(role)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.roles || hasRouteRole(role, item.roles)),
    }))
    .filter((section) => section.items.length > 0);
}

function menuForRole(role: string): SidebarSection[] {
  switch (role) {
    case USER_ROLES.ADMIN:
      return adminSidebarConfig;
    case USER_ROLES.TEACHER:
    case USER_ROLES.SCHOOL_STAFF:
      return employeeSidebarConfig;
    case USER_ROLES.STUDENT:
      return studentSidebarConfig;
    case USER_ROLES.EDUCARD_ADMIN:
      return platformAdminSidebarConfig;
    case USER_ROLES.EDUCARD_AGENT:
      return platformAgentSidebarConfig;
    case USER_ROLES.EDUCARD_ENGINEER:
      return platformEngineerSidebarConfig;
    default:
      return [];
  }
}
