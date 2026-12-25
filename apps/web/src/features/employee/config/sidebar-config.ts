/**
 * Employee Sidebar Configuration
 * Navigation menu for teachers and staff members
 */

import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  CalendarCheck,
  CalendarRange,
  BookOpen,
  ClipboardCheck,
  Settings,
  Briefcase,
  AlertTriangle,
  UserCog,
  School,
  GraduationCap,
  BarChart3,
  CheckSquare,
  ClipboardList,
  FileText,
  BookMarked,
  ClipboardList as SubmissionsIcon,
  Eye,
  ClipboardEdit,
  RotateCcw,
  MessageSquare,
  Megaphone,
  IdCard,
  KeyRound,
} from 'lucide-react';
import type { SidebarSection } from '@/components/layout/dashboard-sidebar';
import { ROUTES } from '@/constants/app-config';
import { ROUTE_ROLES } from '@educard/shared';

/** Pages whose APIs refuse school staff: shown to teachers only (see ROUTE_ROLES). */
const TEACHERS = ROUTE_ROLES.ADMIN_TEACHER;

export const employeeSidebarConfig: SidebarSection[] = [
  {
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        path: ROUTES.EMPLOYEE.DASHBOARD,
      },
      {
        id: 'calendar',
        label: 'Calendar',
        icon: Calendar,
        path: ROUTES.CALENDAR,
      },
      {
        id: 'analytics',
        label: 'Analytics',
        icon: BarChart3,
        path: '/analytics', // TODO: Add proper analytics route
      },
    ],
  },
  {
    title: 'MANAGE',
    items: [
      {
        id: 'teachers',
        label: 'Teachers',
        icon: UserCog,
        path: ROUTES.EMPLOYEE.TEACHERS,
        roles: TEACHERS,
      },
      {
        id: 'classes',
        label: 'Classes',
        icon: School,
        path: ROUTES.EMPLOYEE.CLASSES,
        roles: TEACHERS,
      },
      {
        id: 'students',
        label: 'Students',
        icon: GraduationCap,
        path: ROUTES.STUDENTS,
        roles: TEACHERS,
      },
      {
        id: 'id-card-review',
        label: 'ID Card Review',
        icon: IdCard,
        path: ROUTES.ID_CARD_REVIEW,
        roles: TEACHERS,
        requiresClassTeacher: true,
        requiresApprovedIdCard: true,
      },
      {
        id: 'class-passwords',
        label: 'Class Passwords',
        icon: KeyRound,
        path: ROUTES.CLASS_PASSWORDS,
        roles: TEACHERS,
        requiresClassTeacher: true,
      },
      {
        id: 'subjects',
        label: 'Subjects',
        icon: BookOpen,
        path: ROUTES.SUBJECTS,
        roles: TEACHERS,
      },
    ],
  },
  {
    title: 'COMMUNICATION',
    items: [
      {
        id: 'announcements',
        label: 'Announcements',
        icon: Megaphone,
        path: ROUTES.EMPLOYEE.ANNOUNCEMENTS,
      },
    ],
  },
  {
    title: 'TIMETABLE',
    items: [
      {
        id: 'view-timetable',
        label: 'View Timetable',
        icon: Eye,
        path: ROUTES.TIMETABLE_VIEW,
        roles: TEACHERS,
      },
      {
        id: 'period-overrides',
        label: 'Period Overrides',
        icon: CalendarRange,
        path: ROUTES.TIMETABLE_OVERRIDES,
        roles: TEACHERS,
      },
    ],
  },
  {
    title: 'HOMEWORK',
    items: [
      {
        id: 'homework',
        label: 'Homework',
        icon: BookMarked,
        path: ROUTES.EMPLOYEE.HOMEWORK.LIST,
        roles: TEACHERS,
      },
      {
        id: 'homework-submissions',
        label: 'Submissions',
        icon: SubmissionsIcon,
        path: ROUTES.HOMEWORK_SUBMISSIONS,
        roles: TEACHERS,
      },
    ],
  },
  {
    title: 'EXAMS & MARKS',
    items: [
      {
        id: 'exam-sessions',
        label: 'Exam Sessions',
        icon: ClipboardList,
        path: ROUTES.EXAMS,
      },
      {
        id: 'exams',
        label: 'Exams',
        icon: FileText,
        path: ROUTES.EXAMS_LIST,
        matchPaths: [ROUTES.EXAMS_STATUS_CONTROL],
      },
      {
        id: 'exam-status-control',
        label: 'Status Control',
        icon: RotateCcw,
        path: ROUTES.EXAMS_STATUS_CONTROL,
      },
      {
        id: 'marks-entry',
        label: 'Enter Marks',
        icon: ClipboardEdit,
        path: ROUTES.MARKS_ENTRY,
        roles: TEACHERS,
      },
      {
        id: 'marks-overview',
        label: 'Marks Overview',
        icon: CheckSquare,
        path: ROUTES.MARKS_OVERVIEW,
        roles: TEACHERS,
      },
    ],
  },
  {
    title: 'ATTENDANCE',
    items: [
      {
        id: 'mark-attendance',
        label: 'Mark Attendance',
        icon: ClipboardCheck,
        path: ROUTES.EMPLOYEE.ATTENDANCE.MARK,
        roles: TEACHERS,
      },
      {
        id: 'attendance-summary',
        label: 'View Summary',
        icon: BarChart3,
        path: ROUTES.EMPLOYEE.ATTENDANCE.SUMMARY,
        roles: TEACHERS,
      },
      {
        id: 'attendance-reports',
        label: 'Attendance Report',
        icon: CalendarDays,
        path: ROUTES.EMPLOYEE.ATTENDANCE.REPORT,
        roles: TEACHERS,
      },
      {
        id: 'attendance-timesheet',
        label: 'My Timesheet',
        icon: CalendarCheck,
        path: ROUTES.EMPLOYEE.ATTENDANCE.TIMESHEET,
        roles: TEACHERS,
      },
      {
        id: 'timesheet-approvals',
        label: 'Timesheet Approvals',
        icon: CheckSquare,
        path: ROUTES.EMPLOYEE.ATTENDANCE.APPROVALS,
        roles: TEACHERS,
        requiresSupervisor: true,
      },
    ],
  },
  {
    title: 'LEAVE SYSTEM',
    items: [
      {
        id: 'leave-dashboard',
        label: 'Leave Dashboard',
        icon: Briefcase,
        path: ROUTES.EMPLOYEE.LEAVE.DASHBOARD,
      },
      {
        id: 'leave-reviews',
        label: 'Leave Reviews',
        icon: ClipboardCheck,
        path: ROUTES.EMPLOYEE.LEAVE.REVIEWS,
        roles: TEACHERS,
        requiresSupervisor: true,
      },
      {
        id: 'manage-leave-balance',
        label: 'Manage Leave Balances',
        icon: CalendarDays,
        path: ROUTES.EMPLOYEE.LEAVE.MANAGE_BALANCE,
        roles: TEACHERS,
        requiresSupervisor: true,
      },
      {
        id: 'leave-allocations',
        label: 'Leave Policies',
        icon: CalendarCheck,
        path: ROUTES.EMPLOYEE.LEAVE.ALLOCATIONS,
        roles: TEACHERS,
        requiresSupervisor: true,
      },
    ],
  },
  {
    title: 'PREFERENCES',
    defaultCollapsed: true,
    items: [
      {
        id: 'holidays',
        label: 'Holiday Calendar',
        icon: CalendarDays,
        path: ROUTES.EMPLOYEE.HOLIDAYS,
      },
      {
        id: 'exceptional-work',
        label: 'Exceptional Work Policy',
        icon: AlertTriangle,
        path: ROUTES.EMPLOYEE.EXCEPTIONAL_WORK,
      },
    ],
  },
  {
    title: 'SETTINGS',
    defaultCollapsed: true,
    items: [
      {
        id: 'id-card-approvals',
        label: 'ID Card Approvals',
        icon: ClipboardCheck,
        path: ROUTES.STORE.PROOFS,
        roles: TEACHERS,
      },
      {
        id: 'feedback',
        label: 'Feedback',
        icon: MessageSquare,
        path: ROUTES.FEEDBACK,
      },
      {
        id: 'profile',
        label: 'My Profile',
        icon: Settings,
        path: ROUTES.PROFILE,
      },
    ],
  },
];
