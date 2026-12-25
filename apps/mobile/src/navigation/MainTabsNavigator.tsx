import { isPlatformRole, USER_ROLES } from '@educard/shared';
import React from 'react';

import { NoAccessScreen } from './NoAccessScreen';
import { AdminTabsNavigator } from './tabs/AdminTabsNavigator';
import { EmployeeTabsNavigator } from './tabs/EmployeeTabsNavigator';
import { ParentTabsNavigator } from './tabs/ParentTabsNavigator';
import { PlatformTabsNavigator } from './tabs/PlatformTabsNavigator';

type MainTabsNavigatorProps = {
  role: string | null;
};

/**
 * The tabs for the user's role. EduCard company users run the platform console, not a
 * school portal; school staff use the employee tabs; an unknown role gets no portal,
 * never the admin one.
 */
export function MainTabsNavigator({ role }: Readonly<MainTabsNavigatorProps>) {
  const normalized = role?.toLowerCase();

  if (isPlatformRole(normalized)) {
    return <PlatformTabsNavigator />;
  }

  switch (normalized) {
    case USER_ROLES.ADMIN:
      return <AdminTabsNavigator />;
    case USER_ROLES.TEACHER:
    case USER_ROLES.SCHOOL_STAFF:
      return <EmployeeTabsNavigator />;
    case USER_ROLES.STUDENT:
      return <ParentTabsNavigator />;
    default:
      return <NoAccessScreen />;
  }
}
