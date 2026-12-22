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

export function MainTabsNavigator({ role }: Readonly<MainTabsNavigatorProps>) {
  const normalized = role?.toLowerCase();

  // EduCard company users run the platform console, not a school portal.
  if (isPlatformRole(normalized)) {
    return <PlatformTabsNavigator />;
  }

  // School staff use the employee tabs; an unknown role gets no portal, never the admin one.
  switch (normalized) {
    case USER_ROLES.ADMIN:
      return <AdminTabsNavigator />;
    case USER_ROLES.EMPLOYEE:
    case USER_ROLES.TEACHER:
    case USER_ROLES.SCHOOL_STAFF:
      return <EmployeeTabsNavigator />;
    case USER_ROLES.PARENT:
    case USER_ROLES.STUDENT:
      return <ParentTabsNavigator />;
    default:
      return <NoAccessScreen />;
  }
}
