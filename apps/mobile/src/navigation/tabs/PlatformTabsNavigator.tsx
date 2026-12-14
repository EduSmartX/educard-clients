/**
 * Tabs for EduCard company users (platform console). Admins and agents get the
 * dashboard, manage, schools, complaints and orders; engineers only work their
 * complaints. The bar itself is the app-wide footer (AppFooterNav), so the tab bar stays
 * hidden; for admins and agents Complaints is not in the footer but opens from Manage,
 * and back returns to the tab it was opened from.
 */

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

import { useTabScreenOptions } from '@/components/navigation/tab-config';
import { usePlatformRole } from '@/features/platform';
import type { PlatformTabParamList } from '@/navigation/types';
import ComplaintsScreen from '@/screens/platform/ComplaintsScreen';
import PlatformDashboardScreen from '@/screens/platform/PlatformDashboardScreen';
import PlatformManageScreen from '@/screens/platform/PlatformManageScreen';
import PlatformOrdersScreen from '@/screens/platform/PlatformOrdersScreen';
import SchoolsScreen from '@/screens/platform/SchoolsScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';

const Tab = createBottomTabNavigator<PlatformTabParamList>();

export function PlatformTabsNavigator() {
  const screenOptions = useTabScreenOptions();
  const { isEngineer } = usePlatformRole();

  return (
    <Tab.Navigator
      backBehavior="history"
      screenOptions={{ ...screenOptions, tabBarStyle: { display: 'none' } }}
    >
      {isEngineer ? null : (
        <>
          <Tab.Screen
            name="PlatformDashboard"
            component={PlatformDashboardScreen}
          />
          <Tab.Screen name="PlatformManage" component={PlatformManageScreen} />
          <Tab.Screen name="PlatformSchools" component={SchoolsScreen} />
        </>
      )}
      <Tab.Screen name="PlatformComplaints" component={ComplaintsScreen} />
      {isEngineer ? null : (
        <Tab.Screen name="PlatformOrders" component={PlatformOrdersScreen} />
      )}
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
