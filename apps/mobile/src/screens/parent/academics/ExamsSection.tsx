/**
 * Student Exams — upcoming schedules and completed results.
 */

import { DateFormats, formatDate } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  Award,
  CalendarRange,
  ChevronRight,
  FileText,
} from 'lucide-react-native';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { colors } from '@/constants/colors';
import { useExamSessions, type ExamSession } from '@/features/student-portal';
import type { SharedStackNavigation } from '@/navigation/types';

import { academicsStyles as s } from './academics-styles';

export function ExamsSection() {
  const navigation = useNavigation<SharedStackNavigation>();
  const {
    data: sessions,
    isLoading,
    isRefetching,
    refetch,
  } = useExamSessions();

  const now = Date.now();
  const endTime = (session: ExamSession) =>
    new Date(session.end_date).getTime();
  const completed =
    sessions?.filter(session => {
      const t = endTime(session);
      return !Number.isNaN(t) && t < now;
    }) ?? [];
  const upcoming =
    sessions?.filter(session => {
      const t = endTime(session);
      return Number.isNaN(t) || t >= now;
    }) ?? [];

  const renderSessionCard = (
    session: ExamSession,
    mode: 'schedule' | 'results',
  ) => {
    const isSchedule = mode === 'schedule';
    const accent = isSchedule ? '#6366f1' : '#10b981';
    const soft = isSchedule ? '#eef2ff' : '#ecfdf5';
    const pillBg = isSchedule ? '#e0e7ff' : '#d1fae5';
    const pillText = isSchedule ? '#4338ca' : '#047857';
    const ModeIcon = isSchedule ? CalendarRange : Award;

    return (
      <TouchableOpacity
        key={session.public_id}
        onPress={() =>
          navigation.navigate('StudentExamDetail', {
            id: session.public_id,
            mode,
          })
        }
        style={[
          s.card,
          {
            backgroundColor: soft,
            borderColor: accent,
            borderLeftColor: accent,
          },
        ]}
        activeOpacity={0.7}
      >
        <View style={s.cardTopRow}>
          <View style={e.titleRow}>
            <View style={[e.iconBadge, { backgroundColor: accent }]}>
              <ModeIcon size={18} color="#fff" />
            </View>
            <View style={s.cardTitleWrap}>
              <Text style={s.cardTitle}>{session.name}</Text>
              <Text style={s.cardSubtitle}>{session.academic_year_name}</Text>
            </View>
          </View>
          <ChevronRight size={18} color="#94a3b8" />
        </View>

        <View style={s.cardMetaRow}>
          <CalendarRange size={13} color="#94a3b8" />
          <Text style={s.cardMetaText}>
            {formatDate(session.start_date, DateFormats.SHORT, '—')} —{' '}
            {formatDate(session.end_date, DateFormats.SHORT, '—')}
          </Text>
        </View>

        <View style={[s.pill, { backgroundColor: pillBg }]}>
          <Text style={[s.pillText, { color: pillText }]}>
            {isSchedule ? 'View schedule' : 'View results'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <ScrollView style={s.screen} contentContainerStyle={s.content}>
        <View style={s.stateCard}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
          <Text style={s.stateTitle}>Loading exams</Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
        />
      }
    >
      <Text style={s.sectionTitle}>Upcoming</Text>
      {upcoming.length > 0 ? (
        upcoming.map(session => renderSessionCard(session, 'schedule'))
      ) : (
        <View style={s.emptyInline}>
          <Text style={s.emptyInlineText}>No upcoming exams</Text>
        </View>
      )}

      <Text style={[s.sectionTitle, s.sectionTitleSpaced]}>Completed</Text>
      {completed.length > 0 ? (
        completed.map(session => renderSessionCard(session, 'results'))
      ) : (
        <View style={s.emptyInline}>
          <Text style={s.emptyInlineText}>No completed exams yet</Text>
        </View>
      )}

      {!sessions?.length && (
        <View style={[s.stateCard, s.stateCardSpaced]}>
          <FileText size={32} color="#94a3b8" />
          <Text style={s.stateTitle}>No exam sessions</Text>
          <Text style={s.stateMessage}>
            Exam schedules will appear here once your school publishes them.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const e = StyleSheet.create({
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
});
