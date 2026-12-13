import { isPlatformRole } from '@educard/shared';
import React from 'react';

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

  switch (normalized) {
    case 'admin':
      return <AdminTabsNavigator />;
    case 'employee':
    case 'teacher':
      return <EmployeeTabsNavigator />;
    case 'parent':
    case 'student':
      return <ParentTabsNavigator />;
    default:
      return <AdminTabsNavigator />;
  }
}
