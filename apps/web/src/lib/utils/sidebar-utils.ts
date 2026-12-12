/**
 * Utility to get sidebar configuration based on user role
 */

import { USER_ROLES } from '@educard/shared';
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

export function getSidebarConfig() {
  const role = getStoredUserRole();
  if (!role) {
    return adminSidebarConfig; // Default fallback
  }

  switch (role) {
    case 'admin':
      return adminSidebarConfig;
    case 'teacher':
    case 'staff':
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
      return adminSidebarConfig;
  }
}
