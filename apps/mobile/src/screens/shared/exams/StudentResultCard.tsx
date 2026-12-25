import type {
  MarksOverviewStudent,
  MarksOverviewSubject,
} from '@educard/shared';
import { memo } from 'react';
import { View, Text } from 'react-native';

import { MarksBar } from './MarksBar';
import { marksStyles as s } from './marks-styles';

interface StudentResultCardProps {
  student: MarksOverviewStudent;
  subjects: MarksOverviewSubject[];
}

/**
 * One student's result on the marks overview: pass badge, a bar per subject and the total.
 * Memoized so the FlatList only renders rows whose student or subject list changed.
 */
function StudentResultCardView({
  student,
  subjects,
}: Readonly<StudentResultCardProps>) {
  const summary = student.summary;
  const isPass = summary?.is_pass ?? false;
  const badgeBg = isPass ? '#dcfce7' : '#fee2e2';
  const badgeColor = isPass ? '#16a34a' : '#dc2626';
  return (
    <View style={s.studentCard}>
      <View style={s.studentHeader}>
        <View style={s.flex1}>
          <Text style={s.studentName}>{student.student_name}</Text>
          <Text style={s.studentAdm}>
            {student.admission_number}
            {student.roll_number ? ` · Roll: ${student.roll_number}` : ''}
          </Text>
        </View>
        {!!summary && (
          <View style={[s.passBadge, { backgroundColor: badgeBg }]}>
            <Text style={[s.passText, { color: badgeColor }]}>
              {isPass ? 'PASS' : 'FAIL'}
            </Text>
          </View>
        )}
      </View>

      {/* Per-subject horizontal bars */}
      {student.marks && subjects.length > 0 && (
        <View style={s.marksBarSection}>
          {subjects.map(sub => {
            const mark = student.marks?.[sub.exam_public_id];
            return (
              <View key={sub.exam_public_id} style={s.markBarRow}>
                <Text style={s.markBarSubject} numberOfLines={1}>
                  {sub.subject_name}
                </Text>
                {!mark && <Text style={s.noMark}>—</Text>}
                {mark?.is_absent && (
                  <View style={s.absentBar}>
                    <Text style={s.absentText}>ABSENT</Text>
                  </View>
                )}
                {mark && !mark.is_absent && (
                  <MarksBar
                    obtained={mark.marks_obtained}
                    max={mark.max_marks}
                    pass={sub.passing_marks}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Total summary bar */}
      {!!summary && (
        <View style={s.summarySection}>
          <View style={s.summaryBarRow}>
            <Text style={s.summaryLabel}>Total</Text>
            <MarksBar
              obtained={summary.total_obtained}
              max={summary.total_max}
              pass={summary.total_max * 0.35}
            />
          </View>
          <View style={s.percentageRow}>
            <Text style={s.percentageText}>
              {summary.total_obtained}/{summary.total_max}
            </Text>
            <View style={[s.percentBadge, { backgroundColor: badgeBg }]}>
              <Text style={[s.percentBadgeText, { color: badgeColor }]}>
                {summary.percentage.toFixed(1)}%
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

export const StudentResultCard = memo(StudentResultCardView);
