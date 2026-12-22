/**
 * Utility to get sidebar configuration based on user role
 */

import { USER_ROLES } from '@educard/shared';
import type { SidebarSection } from '@/components/layout/dashboard-sidebar';
import { adminSidebarConfig } from '@/features/admin/config/sidebar-config';
import { employeeSidebarConfig } from '@/features/employee/config/sidebar-config';
import { parentSidebarConfig } from '@/features/parent/config/sidebar-config';
import {
  platformAdminSidebarConfig,
  platformAgentSidebarConfig,
  platformEngineerSidebarConfig,
} from '@/features/platform/config/sidebar-config';
import { studentSidebarConfig } from '@/features/student/config/sidebar-config';
import { getStoredUserRole } from '@/lib/utils/storage';

/** The menu for the stored role. A missing or unknown role gets no menu, never the admin one. */
export function getSidebarConfig(): SidebarSection[] {
  const role = getStoredUserRole();
  if (!role) {
    return [];
  }

  switch (role) {
    case USER_ROLES.ADMIN:
      return adminSidebarConfig;
    case USER_ROLES.TEACHER:
    case USER_ROLES.STAFF:
    case USER_ROLES.SCHOOL_STAFF:
      return employeeSidebarConfig;
    case 'parent':
      return parentSidebarConfig;
    case 'student':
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
