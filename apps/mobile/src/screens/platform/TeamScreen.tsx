/**
 * EduCard staff (agents: their own team, read-only). Admins open a person to edit them,
 * or add someone new.
 */

import {
  STAFF_ROLE_TONES,
  USER_ROLES,
  countOf,
  staffStatus,
  type EducardStaff,
  type ListParams,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { UserPlus, Users } from 'lucide-react-native';
import { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  NameAvatar,
  PlatformListScreen,
  StatusBadge,
  ToneBadge,
  useListControls,
  usePlatformRole,
  useStaffPages,
  type FilterChip,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type { SharedStackNavigation } from '@/navigation/types';

const INACTIVE = 'inactive';

/** The chip as list filters: a role, or switched-off accounts. */
function chipParams(chip: string): ListParams {
  if (chip === INACTIVE) {
    return { is_active: 'false' };
  }
  return chip ? { role: chip } : {};
}

function StaffRow({
  person,
  onPress,
}: Readonly<{ person: EducardStaff; onPress?: () => void }>) {
  const territories = person.profile?.territories.map(item => item.name) ?? [];
  return (
    <TouchableOpacity
      style={platformStyles.card}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={platformStyles.cardTop}>
        <NameAvatar name={person.full_name} photo={person.photo_url} />
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {person.full_name}
          </Text>
          <Text style={platformStyles.meta} numberOfLines={1}>
            {[person.profile?.employee_code, person.profile?.designation?.name]
              .filter(Boolean)
              .join(' · ') || person.email}
          </Text>
        </View>
      </View>
      <View style={platformStyles.badges}>
        <ToneBadge
          tone={STAFF_ROLE_TONES[person.role]}
          label={person.role_label}
        />
        <StatusBadge status={staffStatus(person, 'Waiting to set password')} />
      </View>
      <Text style={platformStyles.meta} numberOfLines={2}>
        {[
          territories.join(', '),
          countOf(person.assigned_organization_count, 'school'),
          person.supervisor && `Reports to ${person.supervisor.full_name}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
    </TouchableOpacity>
  );
}

export default function TeamScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { isAdmin } = usePlatformRole();
  const controls = useListControls();
  const { debouncedSearch, chip } = controls;
  const params = useMemo(
    () => ({ search: debouncedSearch, ...chipParams(chip) }),
    [debouncedSearch, chip],
  );
  const query = useStaffPages(params);
  // Agents' teams hold admins and agents only.
  const chips: FilterChip[] = [
    { value: '', label: 'All' },
    { value: USER_ROLES.EDUCARD_AGENT, label: 'Agents' },
    ...(isAdmin
      ? [
          { value: USER_ROLES.EDUCARD_ENGINEER, label: 'Engineers' },
          { value: USER_ROLES.EDUCARD_ADMIN, label: 'Admins' },
        ]
      : []),
    { value: INACTIVE, label: 'Inactive' },
  ];

  return (
    <PlatformListScreen
      title={isAdmin ? 'EduCard staff' : 'My team'}
      subtitle={
        isAdmin ? 'Admins, agents and engineers' : 'The people you work with'
      }
      showBack
      headerRight={
        isAdmin ? (
          <TouchableOpacity
            accessibilityLabel="Add staff member"
            onPress={() => navigation.navigate('PlatformStaffEditor')}
          >
            <UserPlus size={22} color="#fff" />
          </TouchableOpacity>
        ) : undefined
      }
      search={controls.search}
      onSearch={controls.setSearch}
      searchPlaceholder="Name, email or employee code"
      chips={chips}
      chip={chip}
      onChip={controls.setChip}
      query={query}
      keyOf={person => person.public_id}
      renderItem={person => (
        <StaffRow
          person={person}
          onPress={
            isAdmin
              ? () =>
                  navigation.navigate('PlatformStaffEditor', {
                    id: person.public_id,
                  })
              : undefined
          }
        />
      )}
      noun="staff member"
      emptyIcon={<Users size={40} color="#94a3b8" />}
      emptyMessage="Nobody found"
      errorMessage="Could not load the staff"
    />
  );
}
