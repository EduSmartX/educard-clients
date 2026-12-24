/**
 * ID Card Review (school admin and class teachers) - pick a class and step through its
 * students with Previous / Next. Each student's card is rendered from the school's
 * approved design; anything it is missing is listed, and "Edit details" fixes it.
 * The card refreshes when you come back from editing.
 */

import type { Student, StudentCard } from '@educard/shared';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  IdCard,
  PenLine,
  Users,
} from 'lucide-react-native';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, LoadingState } from '@/components/common/ListStates';
import {
  InfoPoints,
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/ui';
import { useManagedClasses } from '@/features/classes';
import {
  getStudentCard,
  storeKeys,
  useClassRoster,
  useStudentCard,
} from '@/features/store';
import { CardSides } from '@/features/store/components/CardSides';
import { MissingCardFields } from '@/features/store/components/MissingCardFields';
import { StoreHeader } from '@/features/store/components/StoreHeader';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

type ReviewRoute = RouteProp<SharedStackParamList, 'IdCardReview'>;

function toStudentOptions(roster: Student[]): SearchableSelectOption[] {
  return roster.map(student => ({
    value: student.public_id,
    label: student.roll_number
      ? `${student.roll_number} · ${student.full_name}`
      : student.full_name,
  }));
}

/** Load the next student's card in the background so Next feels instant. */
function usePrefetchStudentCard(studentId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (studentId) {
      void queryClient.prefetchQuery({
        queryKey: storeKeys.studentCard(studentId),
        queryFn: () => getStudentCard(studentId),
      });
    }
  }, [studentId, queryClient]);
}

/**
 * The chosen class and student, the class roster and the current student's card. The
 * first class opens straight away. Back from "Edit details", the card and the roster
 * (names, what is missing) are refetched, since a student edit does not refresh the
 * roster on its own.
 */
function useIdCardReview(params: ReviewRoute['params']) {
  const { data: classData, isLoading: classesLoading } =
    useManagedClasses('student');
  const classes = useMemo(() => classData?.classes ?? [], [classData]);
  const [classId, setClassId] = useState<string | undefined>(params?.classId);
  const [studentId, setStudentId] = useState<string | undefined>(
    params?.studentId,
  );

  useEffect(() => {
    if (!classId && classes.length > 0) {
      setClassId(classes[0].public_id);
    }
  }, [classId, classes]);

  const {
    data: roster = [],
    isLoading: rosterLoading,
    refetch: refetchRoster,
  } = useClassRoster(classId);
  const index = Math.max(
    0,
    roster.findIndex(student => student.public_id === studentId),
  );
  const current = roster[index];
  const {
    data: cardResponse,
    isLoading: cardLoading,
    isError: cardError,
    refetch,
  } = useStudentCard(current?.public_id);

  useFocusEffect(
    useCallback(() => {
      if (current?.public_id) {
        void refetch();
        void refetchRoster();
      }
    }, [current?.public_id, refetch, refetchRoster]),
  );

  usePrefetchStudentCard(roster[index + 1]?.public_id);

  const chooseClass = (value: string) => {
    setClassId(value);
    setStudentId(undefined);
  };
  const goTo = (nextIndex: number) => {
    const target = roster[nextIndex];
    if (target) {
      setStudentId(target.public_id);
    }
  };

  return {
    classes,
    classesLoading,
    classId,
    chooseClass,
    setStudentId,
    roster,
    rosterLoading,
    index,
    current,
    goTo,
    card: cardResponse?.data,
    cardLoading,
    cardError,
  };
}

interface ClassStudentPickerProps {
  classOptions: SearchableSelectOption[];
  classId: string | undefined;
  onChooseClass: (value: string) => void;
  roster: Student[];
  rosterLoading: boolean;
  currentId: string | undefined;
  onChooseStudent: (value: string) => void;
  index: number;
  onGoTo: (index: number) => void;
}

/** Class and student pickers with Previous / Next. */
function ClassStudentPicker({
  classOptions,
  classId,
  onChooseClass,
  roster,
  rosterLoading,
  currentId,
  onChooseStudent,
  index,
  onGoTo,
}: Readonly<ClassStudentPickerProps>) {
  const atFirst = index <= 0;
  const atLast = index >= roster.length - 1;
  return (
    <View style={styles.card}>
      <SearchableSelect
        label="Class"
        title="Choose a class"
        options={classOptions}
        value={classId}
        onValueChange={onChooseClass}
        placeholder="Select a class"
      />
      <SearchableSelect
        label="Student"
        title="Choose a student"
        options={toStudentOptions(roster)}
        value={currentId}
        onValueChange={onChooseStudent}
        placeholder={rosterLoading ? 'Loading students…' : 'Select a student'}
        searchPlaceholder="Name or roll number"
        loading={rosterLoading}
        disabled={roster.length === 0}
      />
      <View style={styles.pager}>
        <TouchableOpacity
          style={[styles.pagerButton, atFirst && styles.disabled]}
          disabled={atFirst}
          onPress={() => onGoTo(index - 1)}
          accessibilityLabel="Previous student"
        >
          <ChevronLeft size={20} color="#111827" />
          <Text style={styles.pagerText}>Previous</Text>
        </TouchableOpacity>
        <Text style={styles.position}>
          {roster.length ? `${index + 1} of ${roster.length}` : '0 of 0'}
        </Text>
        <TouchableOpacity
          style={[styles.pagerButton, atLast && styles.disabled]}
          disabled={atLast}
          onPress={() => onGoTo(index + 1)}
          accessibilityLabel="Next student"
        >
          <Text style={styles.pagerText}>Next</Text>
          <ChevronRight size={20} color="#111827" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StudentSummary({
  student,
  onEdit,
}: Readonly<{ student: Student; onEdit: () => void }>) {
  return (
    <View style={styles.card}>
      <View style={styles.studentRow}>
        <View style={styles.flex}>
          <Text style={styles.studentName}>{student.full_name}</Text>
          <Text style={styles.studentMeta}>
            Roll {student.roll_number || '—'} ·{' '}
            {[student.class_info?.class_master_name, student.class_info?.name]
              .filter(Boolean)
              .join(' - ')}
          </Text>
        </View>
        <TouchableOpacity style={styles.editButton} onPress={onEdit}>
          <PenLine size={16} color="#fff" />
          <Text style={styles.editText}>Edit details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface CardPreviewBodyProps {
  card: StudentCard | undefined;
  loading: boolean;
  failed: boolean;
  width: number;
}

/** The rendered card, or why it is not shown. */
function CardPreviewBody({
  card,
  loading,
  failed,
  width,
}: Readonly<CardPreviewBodyProps>) {
  if (loading) {
    return <LoadingState color="#7c3aed" message="Rendering the card…" />;
  }
  if (failed) {
    return (
      <Text style={styles.muted}>
        This card could not be loaded. Only the school admin and the class
        teacher can see a student’s ID card.
      </Text>
    );
  }
  if (!card?.available) {
    return (
      <InfoPoints
        tone="muted"
        items={[
          'No ID card design is approved for this class yet.',
          'Choose or send one under Store Setup, and EduCard will approve it.',
        ]}
      />
    );
  }
  return (
    <>
      {card.design_name ? (
        <Text style={styles.muted}>Design: {card.design_name}</Text>
      ) : null}
      <CardSides
        frontPath={card.front_preview_url}
        backPath={card.back_preview_url || null}
        orientation={card.orientation}
        width={width}
      />
      {(card.missing_fields?.length ?? 0) === 0 ? (
        <View style={styles.okRow}>
          <CheckCircle2 size={18} color="#16a34a" />
          <Text style={styles.okText}>
            Every detail this design prints is filled in.
          </Text>
        </View>
      ) : null}
      <InfoPoints
        tone="muted"
        items={[
          'Check the spelling, photo and class.',
          'The card is filled in from the student’s profile: correct the profile to correct the card.',
        ]}
      />
    </>
  );
}

export default function IdCardReviewScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } = useRoute<ReviewRoute>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const review = useIdCardReview(params);
  const { roster, rosterLoading, current } = review;

  const classOptions = review.classes.map(cls => ({
    value: cls.public_id,
    label: cls.display_name || cls.name,
  }));

  const cardWidth = width - 32 - 32;

  let studentSection: ReactNode = null;
  if (!rosterLoading && roster.length === 0) {
    studentSection = (
      <EmptyState
        icon={<Users size={40} color="#9ca3af" />}
        message="There are no students in this class yet."
      />
    );
  } else if (current) {
    studentSection = (
      <>
        <StudentSummary
          student={current}
          onEdit={() =>
            navigation.navigate('StudentEdit', { id: current.public_id })
          }
        />

        <MissingCardFields
          card={review.card}
          action="The card prints without these. Tap Edit details to fill them in."
        />

        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <IdCard size={18} color="#111827" />
            <Text style={styles.cardTitle}>ID card preview</Text>
          </View>
          <CardPreviewBody
            card={review.card}
            loading={review.cardLoading}
            failed={review.cardError}
            width={cardWidth}
          />
        </View>
      </>
    );
  }

  let content: ReactNode;
  if (review.classesLoading) {
    content = <LoadingState color="#7c3aed" />;
  } else if (review.classes.length === 0) {
    content = (
      <EmptyState
        icon={<Users size={40} color="#9ca3af" />}
        message="No classes to review"
        subMessage="Only the school admin and class teachers can review ID cards."
      />
    );
  } else {
    content = (
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
      >
        <ClassStudentPicker
          classOptions={classOptions}
          classId={review.classId}
          onChooseClass={review.chooseClass}
          roster={roster}
          rosterLoading={rosterLoading}
          currentId={current?.public_id}
          onChooseStudent={review.setStudentId}
          index={review.index}
          onGoTo={review.goTo}
        />

        {studentSection}
      </ScrollView>
    );
  }

  return (
    <View style={[layoutStyles.container, { paddingTop: insets.top }]}>
      <StoreHeader
        title="ID Card Review"
        subtitle="Check each student's card before printing"
      />
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    gap: 12,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pagerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 110,
    justifyContent: 'center',
  },
  pagerText: { fontSize: 15, fontWeight: '600', color: '#111827' },
  disabled: { opacity: 0.4 },
  position: { fontSize: 14, fontWeight: '600', color: '#4b5563' },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  studentName: { fontSize: 18, fontWeight: '700', color: '#111827' },
  studentMeta: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7c3aed',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  editText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  muted: { fontSize: 14, color: '#6b7280', lineHeight: 20 },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  okText: { flex: 1, fontSize: 14, color: '#15803d' },
});
