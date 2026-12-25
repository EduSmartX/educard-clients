/**
 * Admin Dashboard — Premium UI
 * Glassmorphism cards, spring animations, vibrant gradients, floating feel
 */

import { useNavigation } from '@react-navigation/native';
import {
  Users,
  GraduationCap,
  BookOpen,
  Clock,
  Calendar,
  CalendarCheck,
  MessageSquare,
  Settings,
  FileText,
  ClipboardList,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  QuickAccessGrid,
  TodaySchedule,
  StatsGrid,
  VerificationBanner,
  type QuickAccessItem,
  type StatCardData,
} from '@/components/dashboard';
import { GradientHeader, GreetingCard } from '@/components/ui';
import {
  useDashboardAttendanceStats,
  useAttendanceDisplay,
} from '@/features/attendance/hooks';
import { useClasses } from '@/features/classes';
import { HeaderActions } from '@/features/search';
import { useStudents } from '@/features/students';
import { useTeachers } from '@/features/teachers';
import { useMyTimetable } from '@/features/timetable';
import { useAuthStore } from '@/lib/auth-store';
import { navigateToScreen, type MenuTarget } from '@/navigation/nav-targets';
import type { AdminTabNavigation } from '@/navigation/types';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const getGreetingEmoji = () => {
  const hour = new Date().getHours();
  if (hour < 12) return '☀️';
  if (hour < 17) return '🌤️';
  return '🌙';
};

type AdminLinkItem = Omit<QuickAccessItem, 'onPress'> & { screen: MenuTarget };

const adminLinks: AdminLinkItem[] = [
  {
    id: 'homework',
    title: 'Homework',
    icon: BookOpen,
    gradient: ['#7c3aed', '#a78bfa'],
    screen: 'HomeworkList',
  },
  {
    id: 'leave-allocations',
    title: 'Leave Policy',
    icon: FileText,
    gradient: ['#8b5cf6', '#a78bfa'],
    screen: 'LeaveAllocations',
  },
  {
    id: 'org-preferences',
    title: 'Org Prefs',
    icon: SlidersHorizontal,
    gradient: ['#0ea5e9', '#38bdf8'],
    screen: 'Preferences',
  },
  {
    id: 'holiday-calendar',
    title: 'Holidays',
    icon: Calendar,
    gradient: ['#ef4444', '#f87171'],
    screen: 'Holidays',
  },
  {
    id: 'leave-approvals',
    title: 'Leave Appr.',
    icon: CalendarCheck,
    gradient: ['#10b981', '#34d399'],
    screen: 'LeaveApprovals',
  },
  {
    id: 'timesheet-approvals',
    title: 'Timesheets',
    icon: ClipboardList,
    gradient: ['#f59e0b', '#fbbf24'],
    screen: 'TimesheetApprovals',
  },
  {
    id: 'feedback',
    title: 'Feedback',
    icon: MessageSquare,
    gradient: ['#f43f5e', '#fb7185'],
    screen: 'Feedback',
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: Settings,
    gradient: ['#6b7280', '#9ca3af'],
    screen: 'Settings',
  },
];

/** Only the teacher and student totals are used, so no photos are requested. */
export default function AdminDashboardScreen() {
  const navigation = useNavigation<AdminTabNavigation>();
  const user = useAuthStore(state => state.user);
  const [refreshing, setRefreshing] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { data: teachersData, refetch: refetchTeachers } = useTeachers({
    page_size: 1,
    embed_images: false,
  });
  const { data: studentsData, refetch: refetchStudents } = useStudents({
    page_size: 1,
    embed_images: false,
  });
  const { data: classesData, refetch: refetchClasses } = useClasses({
    page_size: 1,
  });
  const { data: attendanceStats, refetch: refetchAttendance } =
    useDashboardAttendanceStats();

  const {
    data: timetableData,
    isLoading: loadingTimetable,
    refetch: refetchTimetable,
  } = useMyTimetable();

  const getAttendanceDisplay = useAttendanceDisplay(attendanceStats);

  const statsConfig: StatCardData[] = useMemo(
    () => [
      {
        id: 'students',
        title: 'Students',
        value: studentsData?.totalCount?.toLocaleString() ?? '0',
        icon: GraduationCap,
        gradient: ['#667eea', '#764ba2', '#8b5cf6'] as const,
        shadowColor: '#764ba2',
      },
      {
        id: 'teachers',
        title: 'Teachers',
        value: teachersData?.totalCount?.toLocaleString() ?? '0',
        icon: Users,
        gradient: ['#06b6d4', '#0891b2', '#0e7490'] as const,
        shadowColor: '#0891b2',
      },
      {
        id: 'classes',
        title: 'Classes',
        value: classesData?.totalCount?.toLocaleString() ?? '0',
        icon: BookOpen,
        gradient: ['#10b981', '#059669', '#047857'] as const,
        shadowColor: '#059669',
      },
      {
        id: 'attendance',
        title: 'Attendance',
        value: getAttendanceDisplay(),
        icon: Clock,
        gradient: ['#f59e0b', '#d97706', '#b45309'] as const,
        shadowColor: '#d97706',
      },
    ],
    [studentsData, teachersData, classesData, getAttendanceDisplay],
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([
      refetchTeachers(),
      refetchStudents(),
      refetchClasses(),
      refetchAttendance(),
      refetchTimetable(),
    ]).finally(() => {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    });
  }, [
    refetchTeachers,
    refetchStudents,
    refetchClasses,
    refetchAttendance,
    refetchTimetable,
  ]);

  const handleLinkPress = (screen?: MenuTarget) => {
    if (screen) navigateToScreen(navigation, screen);
  };

  return (
    <View style={styles.container}>
      <GradientHeader
        greeting={`${getGreeting()} ${getGreetingEmoji()}`}
        title={user?.full_name ?? 'Principal Admin'}
        subtitle="Administrator"
        right={<HeaderActions />}
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10b981"
          />
        }
      >
        <GreetingCard
          name={(user?.full_name ?? 'Admin').split(' ')[0]}
          subtitle="Here is an overview of your school today."
          highlight="Your school is running smoothly!"
          colors={['#4f46e5', '#7c3aed', '#a21caf']}
        />

        {user && (
          <VerificationBanner
            user={user}
            onVerifyEmail={() =>
              navigation.navigate('ChangeEmail', {
                mode: 'verify',
                from: 'dashboard',
              })
            }
            onVerifyPhone={() =>
              navigation.navigate('ChangePhone', {
                mode: 'verify',
                from: 'dashboard',
              })
            }
          />
        )}

        <StatsGrid stats={statsConfig} />

        <Animated.View
          entering={FadeInDown.delay(400).springify().damping(15)}
          style={styles.section}
        >
          <QuickAccessGrid
            items={adminLinks.map(link => ({
              ...link,
              onPress: () => handleLinkPress(link.screen),
            }))}
          />
        </Animated.View>

        <TodaySchedule
          timetableData={timetableData}
          isLoading={loadingTimetable}
          maxDisplay={4}
          onViewAll={() => navigateToScreen(navigation, 'TimetableTeacher')}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0fdf4' },
  content: { flex: 1 },
  scrollContent: { paddingTop: 16, paddingBottom: 100 },
  section: { paddingHorizontal: 16, marginTop: 16 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.2,
  },
  bottomSpacer: { height: 100 },
});
