/**
 * One school's teachers, classes, subjects or students, searchable and paged in as the
 * list scrolls. Teachers and students (active ones only) list just name and role or
 * class; tapping one opens a view-only profile.
 */

import {
  SCHOOL_RESOURCE_COPY,
  type PlatformClass,
  type PlatformStudent,
  type PlatformSubject,
  type PlatformTeacher,
  type SchoolPersonResource,
  type SchoolResource,
  type SchoolResourceRows,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronRight, Users } from 'lucide-react-native';
import { useMemo, type ReactElement } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  NameAvatar,
  PlatformListScreen,
  ToneBadge,
  useListControls,
  useSchoolDataPages,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

/** A person row: coloured initials, name and a sub-line; opens the profile. */
function PersonRow({
  name,
  sub,
  onPress,
}: Readonly<{ name: string; sub?: string; onPress: () => void }>) {
  return (
    <TouchableOpacity style={platformStyles.card} onPress={onPress}>
      <View style={platformStyles.cardTop}>
        <NameAvatar name={name} size={36} />
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {name}
          </Text>
          {sub ? (
            <Text style={platformStyles.meta} numberOfLines={1}>
              {sub}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} color="#94a3b8" />
      </View>
    </TouchableOpacity>
  );
}

function TeacherRow({
  row,
  onOpen,
}: Readonly<{ row: PlatformTeacher; onOpen: () => void }>) {
  return (
    <PersonRow
      name={row.full_name}
      sub={[row.employee_id, row.designation].filter(Boolean).join(' · ')}
      onPress={onOpen}
    />
  );
}

function ClassRow({ row }: Readonly<{ row: PlatformClass }>) {
  return (
    <View style={platformStyles.card}>
      <Text style={platformStyles.title}>{row.display_name}</Text>
      <View style={platformStyles.badges}>
        <ToneBadge
          tone="teal"
          label={`${row.student_count} / ${row.capacity} students`}
        />
        <ToneBadge tone="violet" label={`${row.subject_count} subjects`} />
      </View>
      <Text style={platformStyles.meta}>
        {[
          row.class_teacher_name
            ? `Class teacher: ${row.class_teacher_name}`
            : 'No class teacher',
          row.room_number && `Room ${row.room_number}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
    </View>
  );
}

function SubjectRow({ row }: Readonly<{ row: PlatformSubject }>) {
  return (
    <View style={platformStyles.card}>
      <Text style={platformStyles.title}>
        {row.name}
        {row.code ? ` · ${row.code}` : ''}
      </Text>
      <View style={platformStyles.badges}>
        <ToneBadge tone="teal" label={row.class_name} />
        {row.subject_type_display ? (
          <ToneBadge tone="blue" label={row.subject_type_display} />
        ) : null}
      </View>
      <Text style={platformStyles.meta}>
        {row.teacher_name || 'No teacher assigned'}
      </Text>
    </View>
  );
}

function StudentRow({
  row,
  onOpen,
}: Readonly<{ row: PlatformStudent; onOpen: () => void }>) {
  return (
    <PersonRow
      name={row.full_name}
      sub={[
        row.class_name || 'No class',
        row.roll_number && `Roll ${row.roll_number}`,
        row.admission_number,
      ]
        .filter(Boolean)
        .join(' · ')}
      onPress={onOpen}
    />
  );
}

type OpenPerson = (
  resource: SchoolPersonResource,
  row: { public_id: string; full_name: string },
) => void;

const ROWS: {
  [K in SchoolResource]: (
    row: SchoolResourceRows[K],
    open: OpenPerson,
  ) => ReactElement;
} = {
  teachers: (row, open) => (
    <TeacherRow row={row} onOpen={() => open('teachers', row)} />
  ),
  classes: row => <ClassRow row={row} />,
  subjects: row => <SubjectRow row={row} />,
  students: (row, open) => (
    <StudentRow row={row} onOpen={() => open('students', row)} />
  ),
};

export default function SchoolDataScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformSchoolData'>>();
  const { id, name, resource } = params;
  const copy = SCHOOL_RESOURCE_COPY[resource];
  const controls = useListControls();
  const listParams = useMemo(
    () => ({ organization: id, search: controls.debouncedSearch }),
    [id, controls.debouncedSearch],
  );
  const query = useSchoolDataPages(resource, listParams);
  const open: OpenPerson = (personResource, row) =>
    navigation.navigate('PlatformSchoolPerson', {
      organization: id,
      resource: personResource,
      id: row.public_id,
      name: row.full_name,
    });
  const renderRow = ROWS[resource] as (
    row: SchoolResourceRows[SchoolResource],
    openPerson: OpenPerson,
  ) => ReactElement;

  return (
    <PlatformListScreen
      title={copy.label}
      subtitle={name}
      showBack
      search={controls.search}
      onSearch={controls.setSearch}
      searchPlaceholder={copy.searchPlaceholder}
      query={query}
      keyOf={row => row.public_id}
      renderItem={row => renderRow(row, open)}
      noun={copy.noun}
      emptyIcon={<Users size={40} color="#94a3b8" />}
      emptyMessage={copy.emptyMessage}
      errorMessage={`Could not load the ${copy.label.toLowerCase()}`}
    />
  );
}
