/**
 * EduCard's change requests before it sends a class's ID cards, one card per class (in the
 * approvals list and on the order): tap to see the students with the details asked for
 * (ticked once filled in); tapping a student opens them on ID Card Review. The school's
 * own details are listed once. Each class starts collapsed.
 */
import { formatDate, type IdCardCorrectionLine } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { SharedStackNavigation } from '@/navigation/types';

function CorrectionLine({ line }: Readonly<{ line: IdCardCorrectionLine }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const [open, setOpen] = useState(false);
  const allDone = line.open_count === 0 && line.school_missing.length === 0;
  const plural = line.open_count === 1 ? '' : 's';
  const summary = allDone
    ? 'all fixed'
    : `${line.open_count} student${plural} to fix`;

  return (
    <View style={[styles.card, allDone ? styles.cardDone : styles.cardOpen]}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${line.class_name}, changes requested by EduCard, ${summary}`}
      >
        <View style={styles.flex}>
          <Text style={styles.title}>{line.class_name}</Text>
          <Text style={styles.request}>
            Changes requested by EduCard · {summary}
          </Text>
          <Text style={styles.meta}>
            Order {line.order_number} · asked on {formatDate(line.sent_at)} ·
            tap to {open ? 'hide' : 'see'} students
          </Text>
        </View>
        {open ? (
          <ChevronUp size={18} color="#92400e" />
        ) : (
          <ChevronDown size={18} color="#92400e" />
        )}
      </TouchableOpacity>
      {line.school_missing.length > 0 ? (
        <Text style={styles.school}>
          Your school&apos;s own details are missing too:{' '}
          {line.school_missing.join(', ')}. Fill them in on the ID card product
          in Store setup.
        </Text>
      ) : null}
      {open
        ? line.students.map(student => (
            <TouchableOpacity
              key={student.public_id}
              style={styles.student}
              onPress={() =>
                navigation.navigate('IdCardReview', {
                  classId: line.class_public_id,
                  studentId: student.public_id,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Fix ${student.name}`}
            >
              <View style={styles.flex}>
                <Text style={styles.name}>
                  {student.roll_number ? `${student.roll_number} · ` : ''}
                  {student.name}
                </Text>
                <View style={styles.chips}>
                  {student.fields.map(field => (
                    <View
                      key={field.field}
                      style={[
                        styles.chip,
                        field.done ? styles.chipDone : styles.chipOpen,
                      ]}
                      accessible
                      accessibilityLabel={`${field.label}: ${
                        field.done ? 'fixed' : 'still to fix'
                      }`}
                    >
                      {field.done ? <Check size={11} color="#166534" /> : null}
                      <Text
                        style={
                          field.done ? styles.chipTextDone : styles.chipText
                        }
                      >
                        {field.label}
                      </Text>
                    </View>
                  ))}
                </View>
                {student.note ? (
                  <Text style={styles.note}>“{student.note}”</Text>
                ) : null}
              </View>
              <ChevronRight size={18} color="#9ca3af" />
            </TouchableOpacity>
          ))
        : null}
    </View>
  );
}

export function IdCardCorrectionsPanel({
  lines,
}: Readonly<{ lines: IdCardCorrectionLine[] }>) {
  if (lines.length === 0) {
    return null;
  }
  return (
    <View style={styles.list}>
      {lines.map(line => (
        <CorrectionLine
          key={`${line.order_public_id}-${line.class_public_id}`}
          line={line}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 8 },
  cardOpen: { borderColor: '#fcd34d', backgroundColor: '#fffbeb' },
  cardDone: { borderColor: '#86efac', backgroundColor: '#f0fdf4' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  request: { fontSize: 13, fontWeight: '600', color: '#be123c', marginTop: 2 },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  school: { fontSize: 13, color: '#92400e' },
  student: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
  },
  name: { fontSize: 14, fontWeight: '600', color: '#111827' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  chipOpen: { backgroundColor: '#fef3c7' },
  chipDone: { backgroundColor: '#dcfce7' },
  chipText: { fontSize: 12, color: '#92400e' },
  chipTextDone: { fontSize: 12, color: '#166534' },
  note: { fontSize: 12, color: '#6b7280', fontStyle: 'italic', marginTop: 4 },
});
