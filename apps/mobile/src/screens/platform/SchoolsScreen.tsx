/**
 * Schools: every registered school (agents: the ones they look after), with its
 * approval status and agent. Opens the school's profile.
 */

import {
  countOf,
  schoolStatus,
  type ListParams,
  type PlatformOrganizationRow,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Building2 } from 'lucide-react-native';
import { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  NameAvatar,
  PlatformListScreen,
  StatusBadge,
  ToneBadge,
  useListControls,
  useOrganizationPages,
  usePlatformRole,
  type FilterChip,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  PlatformTabNavigation,
  PlatformTabParamList,
} from '@/navigation/types';

const UNASSIGNED = 'unassigned';

const CHIPS: FilterChip[] = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

/** The chip as list filters: a status, or schools without an agent. */
function chipParams(chip: string): ListParams {
  if (chip === UNASSIGNED) {
    return { unassigned: 'true' };
  }
  return chip ? { status: chip } : {};
}

function SchoolRow({
  school,
  onPress,
}: Readonly<{ school: PlatformOrganizationRow; onPress: () => void }>) {
  const place = [school.city, school.state].filter(Boolean).join(', ');
  return (
    <TouchableOpacity style={platformStyles.card} onPress={onPress}>
      <View style={platformStyles.cardTop}>
        <NameAvatar name={school.name} />
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {school.name}
          </Text>
          <Text style={platformStyles.meta} numberOfLines={1}>
            {[place, school.territory?.name].filter(Boolean).join(' · ') ||
              'No location'}
          </Text>
        </View>
      </View>
      <View style={platformStyles.badges}>
        <StatusBadge status={schoolStatus(school)} />
        {school.assigned_agent ? (
          <ToneBadge tone="violet" label={school.assigned_agent.full_name} />
        ) : (
          <ToneBadge tone="amber" label="No agent" />
        )}
        {school.open_feedback_count ? (
          <ToneBadge
            tone="rose"
            label={`${school.open_feedback_count} open tickets`}
          />
        ) : null}
      </View>
      <Text style={platformStyles.meta}>
        {countOf(school.student_count, 'student')} ·{' '}
        {countOf(school.teacher_count, 'teacher')}
      </Text>
    </TouchableOpacity>
  );
}

export default function SchoolsScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  const route = useRoute<RouteProp<PlatformTabParamList, 'PlatformSchools'>>();
  const { isAdmin } = usePlatformRole();
  const controls = useListControls(route.params?.filter);
  const { debouncedSearch, chip } = controls;
  const params = useMemo(
    () => ({ search: debouncedSearch, ...chipParams(chip) }),
    [debouncedSearch, chip],
  );
  const query = useOrganizationPages(params);
  // Assigning agents is an admin job, so only admins filter on it.
  const chips = isAdmin
    ? [...CHIPS, { value: UNASSIGNED, label: 'No agent' }]
    : CHIPS;

  return (
    <PlatformListScreen
      title="Schools"
      subtitle={isAdmin ? 'Every EduCard school' : 'The schools you look after'}
      search={controls.search}
      onSearch={controls.setSearch}
      searchPlaceholder="School, city or principal"
      chips={chips}
      chip={chip}
      onChip={controls.setChip}
      query={query}
      keyOf={school => school.public_id}
      renderItem={school => (
        <SchoolRow
          school={school}
          onPress={() =>
            navigation.navigate('PlatformSchool', { id: school.public_id })
          }
        />
      )}
      noun="school"
      emptyIcon={<Building2 size={40} color="#94a3b8" />}
      emptyMessage="No schools found"
      errorMessage="Could not load the schools"
    />
  );
}
