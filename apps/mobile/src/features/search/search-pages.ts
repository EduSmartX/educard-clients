/**
 * The screens each role can open, as page-search entries: typing "fees", "leave" or
 * "timetable" finds them from the first keystroke with no API call. Mirrors each
 * role's tabs and menus (Management, My Work, Admin, the parent tabs, the console).
 */

import {
  isPlatformRole,
  synonymsFor,
  USER_ROLES,
  type SearchPageEntry,
} from '@educard/shared';
import {
  BarChart3,
  BookMarked,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  IndianRupee,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  Package,
  Repeat,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react-native';

import { canOpenScreen } from '@/navigation/screen-roles';
import type {
  ParentTabParamList,
  PlatformTabParamList,
  SharedStackParamList,
} from '@/navigation/types';

/** Where a page opens: a shared-stack screen or one of the role's tabs. */
export type PageDestination =
  | { kind: 'stack'; screen: keyof SharedStackParamList; params?: object }
  | {
      kind: 'tab';
      screen: keyof ParentTabParamList | keyof PlatformTabParamList;
    };

export interface MobilePageEntry extends SearchPageEntry {
  icon: LucideIcon;
  destination: PageDestination;
}

const stack = (
  screen: keyof SharedStackParamList,
  params?: object,
): PageDestination => ({ kind: 'stack', screen, params });
const tab = (
  screen: keyof ParentTabParamList | keyof PlatformTabParamList,
): PageDestination => ({ kind: 'tab', screen });

/** The path is unique per destination so page search drops duplicates. */
function page(
  id: string,
  label: string,
  section: string,
  icon: LucideIcon,
  destination: PageDestination,
  keywords: string[] = [],
): MobilePageEntry {
  return {
    id,
    label,
    section,
    icon,
    destination,
    path: `${destination.kind}:${destination.screen}:${id}`,
    keywords: [...keywords, ...synonymsFor(label), ...synonymsFor(section)],
  };
}

const MANAGE = 'Management';
const WORK = 'My Work';
const ADMIN = 'Admin';
const ACCOUNT = 'Account';
const ACADEMICS = 'Academics';

const SETTINGS = page(
  'settings',
  'Settings',
  ACCOUNT,
  Settings,
  tab('Settings'),
);
const PROFILE = page(
  'profile',
  'Profile',
  ACCOUNT,
  UserCheck,
  stack('Profile'),
);
const FEEDBACK = page(
  'feedback',
  'Feedback',
  ACCOUNT,
  MessageSquare,
  stack('Feedback'),
);
const HOLIDAYS = page(
  'holidays',
  'Holidays',
  ADMIN,
  CalendarDays,
  stack('Holidays'),
);
const ANNOUNCEMENTS = page(
  'announcements',
  'Announcements',
  ADMIN,
  Megaphone,
  stack('Announcements'),
);

/** Management and My Work entries admins and teachers share. */
const STAFF_PAGES: MobilePageEntry[] = [
  page('teachers', 'Teachers', MANAGE, UserCheck, stack('Teachers')),
  page('classes', 'Classes', MANAGE, Building2, stack('Classes')),
  page('students', 'Students', MANAGE, GraduationCap, stack('Students')),
  page('subjects', 'Subjects', MANAGE, BookMarked, stack('Subjects')),
  page('timetable', 'Timetable', MANAGE, Clock, stack('Timetable')),
  page('my-timetable', 'My Timetable', WORK, Clock, stack('TimetableTeacher')),
  page('homework', 'Homework', WORK, FileText, stack('HomeworkList')),
  page(
    'mark-attendance',
    'Mark Attendance',
    WORK,
    ClipboardCheck,
    stack('AttendanceMark'),
  ),
  page(
    'attendance-reports',
    'Attendance Reports',
    WORK,
    BarChart3,
    stack('AttendanceReport'),
  ),
  page('exams', 'Exams & Marks', WORK, GraduationCap, stack('ExamSessions'), [
    'enter marks',
  ]),
  page('my-leaves', 'My Leaves', WORK, CalendarDays, stack('LeaveMyRequests')),
  page('apply-leave', 'Apply Leave', WORK, CalendarDays, stack('LeaveApply')),
  page(
    'my-timesheet',
    'My Timesheet',
    WORK,
    Clock,
    stack('TimesheetMySubmissions'),
  ),
  page(
    'leave-approvals',
    'Leave Approvals',
    ADMIN,
    ClipboardCheck,
    stack('LeaveApprovals'),
  ),
  page(
    'timesheet-approvals',
    'Timesheet Approvals',
    ADMIN,
    ClipboardCheck,
    stack('TimesheetApprovals'),
  ),
  HOLIDAYS,
  ANNOUNCEMENTS,
];

const ADMIN_PAGES: MobilePageEntry[] = [
  ...STAFF_PAGES,
  page(
    'fee-dashboard',
    'Fee Management',
    ADMIN,
    IndianRupee,
    stack('FeeDashboard'),
  ),
  page(
    'fee-payments',
    'Fee Payments',
    ADMIN,
    IndianRupee,
    stack('FeePayments'),
  ),
  page(
    'student-fees',
    'Student Fees',
    ADMIN,
    IndianRupee,
    stack('FeeStudentFees'),
  ),
  page(
    'leave-policies',
    'Leave Policies',
    ADMIN,
    SlidersHorizontal,
    stack('LeaveAllocations'),
  ),
  page(
    'leave-balances',
    'Manage Leave Balances',
    ADMIN,
    SlidersHorizontal,
    stack('LeaveManageBalances'),
  ),
  page(
    'work-exceptions',
    'Work Exceptions',
    ADMIN,
    CalendarDays,
    stack('ExceptionalWork'),
  ),
  page(
    'preferences',
    'Org Preferences',
    ADMIN,
    SlidersHorizontal,
    stack('Preferences'),
  ),
  page('organization', 'Organization', ADMIN, Building2, stack('Organization')),
  page('store', 'Store', ADMIN, ShoppingBag, stack('StoreCatalog'), [
    'id cards',
  ]),
  page('store-orders', 'Store Orders', ADMIN, Package, stack('StoreOrders')),
  FEEDBACK,
  PROFILE,
  SETTINGS,
];

const TEACHER_PAGES: MobilePageEntry[] = [
  ...STAFF_PAGES,
  FEEDBACK,
  PROFILE,
  SETTINGS,
];

const task = (name: SharedStackParamList['StudentAcademicsTask']['task']) =>
  stack('StudentAcademicsTask', { task: name });

/** A student, or a parent signed in to their child's account. */
const STUDENT_PAGES: MobilePageEntry[] = [
  page('timetable', 'Timetable', ACADEMICS, Clock, task('timetable')),
  page('homework', 'Homework', ACADEMICS, FileText, task('homework')),
  page('exams', 'Exams', ACADEMICS, GraduationCap, task('exams')),
  page('marks', 'Marks', ACADEMICS, GraduationCap, task('marks')),
  page(
    'attendance',
    'Attendance',
    ACADEMICS,
    ClipboardCheck,
    tab('Attendance'),
  ),
  page('fees', 'Fees', ACCOUNT, IndianRupee, tab('Fees')),
  page('leave', 'Leave', ACCOUNT, CalendarDays, stack('StudentLeave'), [
    'apply leave',
  ]),
  page('holidays', 'Holidays', ACADEMICS, CalendarDays, stack('Holidays')),
  { ...ANNOUNCEMENTS, section: ACADEMICS },
  page(
    'switch-profile',
    'Switch Profile',
    ACCOUNT,
    Repeat,
    stack('SwitchProfile'),
    ['sibling', 'child'],
  ),
  FEEDBACK,
  PROFILE,
  SETTINGS,
];

const CONSOLE = 'Console';
const PLATFORM_DASHBOARD = page(
  'platform-dashboard',
  'Dashboard',
  CONSOLE,
  LayoutGrid,
  tab('PlatformDashboard'),
);
const PLATFORM_SCHOOLS = page(
  'platform-schools',
  'Schools',
  CONSOLE,
  Building2,
  tab('PlatformSchools'),
  ['pending approval', 'onboarding'],
);
const PLATFORM_COMPLAINTS = page(
  'platform-complaints',
  'Complaints',
  CONSOLE,
  MessageSquare,
  tab('PlatformComplaints'),
  ['tickets', 'support'],
);
const PLATFORM_ORDERS = page(
  'platform-orders',
  'Orders',
  CONSOLE,
  Package,
  tab('PlatformOrders'),
);

const PLATFORM_ADMIN_PAGES: MobilePageEntry[] = [
  PLATFORM_DASHBOARD,
  PLATFORM_SCHOOLS,
  PLATFORM_COMPLAINTS,
  PLATFORM_ORDERS,
  page(
    'platform-staff',
    'EduCard Staff',
    CONSOLE,
    Users,
    stack('PlatformTeam'),
    ['team'],
  ),
  page(
    'platform-masters',
    'Master Data',
    CONSOLE,
    SlidersHorizontal,
    stack('PlatformMasters'),
  ),
  page(
    'platform-catalog',
    'Store Catalog',
    CONSOLE,
    ShoppingBag,
    stack('PlatformStoreCatalog'),
  ),
  page('platform-reviews', 'Reviews', CONSOLE, Star, stack('PlatformReviews'), [
    'ratings',
    'testimonials',
  ]),
  SETTINGS,
];

const PLATFORM_AGENT_PAGES: MobilePageEntry[] = [
  PLATFORM_DASHBOARD,
  PLATFORM_SCHOOLS,
  PLATFORM_COMPLAINTS,
  PLATFORM_ORDERS,
  page('platform-team', 'My Team', CONSOLE, Users, stack('PlatformTeam'), [
    'staff',
  ]),
  SETTINGS,
];

const PLATFORM_ENGINEER_PAGES: MobilePageEntry[] = [
  { ...PLATFORM_COMPLAINTS, label: 'My Complaints' },
  SETTINGS,
];

/** The role's search pages, without any stack screen the role has not registered. */
export function pagesForRole(role: string | undefined): MobilePageEntry[] {
  return rolePages(role).filter(
    entry =>
      entry.destination.kind === 'tab' ||
      canOpenScreen(role, entry.destination.screen),
  );
}

function rolePages(role: string | undefined): MobilePageEntry[] {
  const normalized = role?.toLowerCase();
  if (isPlatformRole(normalized)) {
    if (normalized === USER_ROLES.EDUCARD_ADMIN) {
      return PLATFORM_ADMIN_PAGES;
    }
    return normalized === USER_ROLES.EDUCARD_AGENT
      ? PLATFORM_AGENT_PAGES
      : PLATFORM_ENGINEER_PAGES;
  }
  switch (normalized) {
    case USER_ROLES.ADMIN:
      return ADMIN_PAGES;
    case USER_ROLES.TEACHER:
      return TEACHER_PAGES;
    case USER_ROLES.STUDENT:
      return STUDENT_PAGES;
    default:
      return [];
  }
}
