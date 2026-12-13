/**
 * Platform dashboard: EduCard's schools, students, teachers and orders at a glance, and
 * the work waiting on EduCard. Agents see only the schools they look after.
 */

import {
  ORDER_STATUS_LABELS,
  formatNumber,
  percentOf,
  type PlatformTone,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  Building2,
  ChevronRight,
  Clock,
  GraduationCap,
  MessageSquareWarning,
  Package,
  UserX,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';

import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { StatsGrid, type StatCardData } from '@/components/dashboard';
import { ScreenHeader } from '@/components/ui';
import {
  Section,
  TONE_COLORS,
  usePlatformDashboard,
  usePlatformRole,
} from '@/features/platform';
import {
  PLATFORM_GRADIENT,
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { useAuthStore } from '@/lib/auth-store';
import type { PlatformTabNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';

function AttentionRow({
  icon: Icon,
  label,
  count,
  tone,
  onPress,
}: Readonly<{
  icon: LucideIcon;
  label: string;
  count: number;
  tone: PlatformTone;
  onPress: () => void;
}>) {
  const colors = TONE_COLORS[count ? tone : 'slate'];
  return (
    <TouchableOpacity
      style={[styles.attention, { borderLeftColor: colors.border }]}
      onPress={onPress}
    >
      <View style={[styles.attentionIcon, { backgroundColor: colors.bg }]}>
        <Icon size={16} color={colors.text} />
      </View>
      <Text style={styles.attentionLabel}>{label}</Text>
      <Text style={[styles.attentionCount, { color: colors.text }]}>
        {formatNumber(count)}
      </Text>
      <ChevronRight size={16} color="#94a3b8" />
    </TouchableOpacity>
  );
}

export default function PlatformDashboardScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  const firstName = useAuthStore(
    state => state.user?.full_name?.split(' ')[0] ?? '',
  );
  const { isAdmin } = usePlatformRole();
  const { data, isLoading, isError, isRefetching, refetch } =
    usePlatformDashboard();

  const header = (
    <ScreenHeader
      title={`Welcome${firstName ? `, ${firstName}` : ''}`}
      subtitle={
        isAdmin
          ? 'Everything happening across EduCard schools'
          : 'The schools you look after, at a glance'
      }
      colors={PLATFORM_GRADIENT}
      showBack={false}
    />
  );

  if (isLoading || (!data && !isError)) {
    return (
      <View style={layoutStyles.container}>
        {header}
        <LoadingState color={PLATFORM_PRIMARY} />
      </View>
    );
  }
  if (!data) {
    return (
      <View style={layoutStyles.container}>
        {header}
        <ErrorState
          message="Could not load the dashboard"
          onRetry={() => void refetch()}
        />
      </View>
    );
  }

  const { organizations, students, orders, feedback } = data;
  const fill = percentOf(students.added, students.expected);
  const stats: StatCardData[] = [
    {
      id: 'schools',
      title: 'Schools',
      value: formatNumber(organizations.total),
      icon: Building2,
      gradient: ['#7c3aed', '#8b5cf6', '#a78bfa'],
      shadowColor: '#7c3aed',
    },
    {
      id: 'students',
      title: fill === null ? 'Students added' : `Students · ${fill}%`,
      value: formatNumber(students.added),
      icon: GraduationCap,
      gradient: ['#0d9488', '#14b8a6', '#2dd4bf'],
      shadowColor: '#0d9488',
    },
    {
      id: 'teachers',
      title: 'Teachers',
      value: formatNumber(data.teachers),
      icon: Users,
      gradient: ['#0284c7', '#0ea5e9', '#38bdf8'],
      shadowColor: '#0284c7',
    },
    {
      id: 'orders',
      title: 'Open orders',
      value: formatNumber(orders.open),
      icon: Package,
      gradient: ['#d97706', '#f59e0b', '#fbbf24'],
      shadowColor: '#d97706',
    },
  ];
  const orderStatuses = Object.entries(orders.by_status).sort(
    ([, a], [, b]) => b - a,
  );

  return (
    <View style={layoutStyles.container}>
      {header}
      <ScrollView
        contentContainerStyle={platformStyles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
          />
        }
      >
        {/* The grid brings its own side padding. */}
        <View style={styles.statsBleed}>
          <StatsGrid stats={stats} />
        </View>

        <Section title="Needs attention">
          <AttentionRow
            icon={Clock}
            tone="amber"
            label="Schools awaiting approval"
            count={organizations.pending}
            onPress={() =>
              navigation.navigate('PlatformSchools', { filter: 'pending' })
            }
          />
          <AttentionRow
            icon={MessageSquareWarning}
            tone="rose"
            label="Open complaints"
            count={feedback.complaints_open}
            onPress={() =>
              navigation.navigate('PlatformComplaints', { filter: 'open' })
            }
          />
          <AttentionRow
            icon={Package}
            tone="blue"
            label="Orders in progress"
            count={orders.open}
            onPress={() => navigation.navigate('PlatformOrders')}
          />
          {isAdmin ? (
            <AttentionRow
              icon={UserX}
              tone="violet"
              label="Schools without an agent"
              count={organizations.without_agent}
              onPress={() =>
                navigation.navigate('PlatformSchools', { filter: 'unassigned' })
              }
            />
          ) : null}
        </Section>

        <TouchableOpacity
          style={[platformStyles.card, styles.teamLink]}
          onPress={() => navigation.navigate('PlatformTeam')}
        >
          <Users size={18} color={PLATFORM_PRIMARY} />
          <Text style={[platformStyles.title, styles.teamText]}>
            {isAdmin ? 'EduCard staff' : 'My team'}
          </Text>
          <ChevronRight size={18} color="#94a3b8" />
        </TouchableOpacity>

        {orderStatuses.length > 0 ? (
          <Section title="Orders by status">
            {orderStatuses.map(([status, count]) => (
              <View key={status} style={platformStyles.row}>
                <Text style={platformStyles.rowLabel}>
                  {ORDER_STATUS_LABELS[status] ?? status}
                </Text>
                <Text style={platformStyles.rowValue}>
                  {formatNumber(count)}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        {data.top_locations.length > 0 ? (
          <Section title="Top states">
            {data.top_locations.map(location => (
              <View key={location.address__state} style={platformStyles.row}>
                <Text style={platformStyles.rowLabel}>
                  {location.address__state || 'Not set'}
                </Text>
                <Text style={platformStyles.rowValue}>
                  {formatNumber(location.total)}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  statsBleed: { marginHorizontal: -16 },
  attention: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  attentionIcon: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  attentionCount: { fontSize: 14, fontWeight: '700' },
  teamLink: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teamText: { flex: 1 },
});
