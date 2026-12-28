/**
 * EduCard platform console sidebars: one flat list, no section headings.
 * Admins run the company console; agents only see the schools assigned to them; engineers
 * only the complaints assigned to them.
 */

import {
  Activity,
  Building2,
  Database,
  LayoutDashboard,
  MessageSquareWarning,
  Package,
  School,
  ShoppingCart,
  Star,
  Upload,
  Users,
} from 'lucide-react';
import type { SidebarSection } from '@/components/layout/dashboard-sidebar';
import { ROUTES } from '@/constants/app-config';

// Each menu item keeps one colour, so it is easy to spot at a glance.
const TILES = {
  teal: 'bg-teal-50 text-teal-600',
  violet: 'bg-[#f3efff] text-violet-600',
  rose: 'bg-rose-50 text-rose-500',
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-sky-50 text-sky-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
};

const dashboard = {
  id: 'platform-dashboard',
  label: 'Dashboard',
  icon: LayoutDashboard,
  path: ROUTES.PLATFORM.DASHBOARD,
  iconTile: TILES.teal,
};

const schools = {
  id: 'platform-organizations',
  label: 'Schools',
  icon: School,
  path: ROUTES.PLATFORM.ORGANIZATIONS,
  matchPaths: [ROUTES.PLATFORM.ORGANIZATIONS],
  iconTile: TILES.violet,
};

const feedback = {
  id: 'platform-feedback',
  label: 'Complaints',
  icon: MessageSquareWarning,
  path: ROUTES.PLATFORM.FEEDBACK,
  iconTile: TILES.rose,
};

const store = {
  id: 'platform-catalog',
  label: 'Store',
  icon: ShoppingCart,
  path: ROUTES.PLATFORM.CATALOG,
  matchPaths: [
    ROUTES.PLATFORM.CATALOG,
    '/platform/store/products',
    '/platform/store/designs',
    ROUTES.PLATFORM.DESIGN_REQUESTS,
  ],
  iconTile: TILES.amber,
};

const orders = {
  id: 'platform-orders',
  label: 'Orders',
  icon: Package,
  path: ROUTES.PLATFORM.ORDERS,
  matchPaths: [ROUTES.PLATFORM.ORDERS, '/platform/store/shipments'],
  iconTile: TILES.blue,
};

const backgroundTasks = {
  id: 'platform-background-tasks',
  label: 'Background Tasks',
  icon: Activity,
  path: ROUTES.PLATFORM.BACKGROUND_TASKS,
  iconTile: TILES.blue,
};

export const platformAdminSidebarConfig: SidebarSection[] = [
  {
    items: [
      dashboard,
      schools,
      feedback,
      {
        id: 'platform-reviews',
        label: 'Reviews',
        icon: Star,
        path: ROUTES.PLATFORM.REVIEWS,
        iconTile: TILES.amber,
      },
      store,
      orders,
      {
        id: 'platform-staff',
        label: 'Company',
        icon: Building2,
        path: ROUTES.PLATFORM.STAFF,
        iconTile: TILES.indigo,
      },
      {
        id: 'platform-masters',
        label: 'Master Data',
        icon: Database,
        path: ROUTES.PLATFORM.MASTERS,
        iconTile: TILES.emerald,
      },
      backgroundTasks,
    ],
  },
];

/** Engineers work the complaints assigned to them and watch background tasks. */
export const platformEngineerSidebarConfig: SidebarSection[] = [
  {
    items: [{ ...feedback, label: 'My Complaints' }, backgroundTasks],
  },
];

export const platformAgentSidebarConfig: SidebarSection[] = [
  {
    items: [
      dashboard,
      schools,
      feedback,
      orders,
      {
        id: 'platform-design-requests',
        label: 'ID Card Uploads',
        icon: Upload,
        path: ROUTES.PLATFORM.DESIGN_REQUESTS,
        iconTile: TILES.amber,
      },
      {
        id: 'platform-team',
        label: 'My Team',
        icon: Users,
        path: ROUTES.PLATFORM.STAFF,
        iconTile: TILES.indigo,
      },
    ],
  },
];
