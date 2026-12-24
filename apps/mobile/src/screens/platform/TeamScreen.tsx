/**
 * EduCard staff (agents: their own team, read-only). Tapping a person opens their page.
 * Admins also get view / edit / delete on each row, a Deleted filter to find removed
 * staff, and restore there, the same as teachers in a school.
 */

import {
  STAFF_ROLE_TONES,
  USER_ROLES,
  countOf,
  staffAttention,
  type EducardStaff,
  type ListParams,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { UserPlus, Users } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { ConfirmDialog, EntityActions } from '@/components/common';
import {
  NameAvatar,
  PlatformListScreen,
  StatusBadge,
  ToneBadge,
  useDeleteStaff,
  useListControls,
  usePlatformRole,
  useRestoreStaff,
  useStaffPages,
  type FilterChip,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import { getMediaUrl } from '@/constants/config';
import { useAuthStore } from '@/lib/auth-store';
import type { SharedStackNavigation } from '@/navigation/types';

const INACTIVE = 'inactive';
const DELETED = 'deleted';

/** The chip as list filters: a role, switched-off accounts or deleted staff. */
function chipParams(chip: string): ListParams {
  if (chip === INACTIVE) {
    return { is_active: 'false' };
  }
  if (chip === DELETED) {
    return { is_deleted: 'true' };
  }
  return chip ? { role: chip } : {};
}

interface RowActions {
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onRestore?: () => void;
}

/** A staff member's card. Active is the norm; only what needs attention is flagged (deleted, off, no password). */
function StaffRow({
  person,
  actions,
  canManage,
}: Readonly<{
  person: EducardStaff;
  actions: RowActions;
  canManage: boolean;
}>) {
  const territories = person.profile?.territories.map(item => item.name) ?? [];
  const attention = staffAttention(person, 'Waiting to set password');
  return (
    <TouchableOpacity style={platformStyles.card} onPress={actions.onView}>
      <View style={platformStyles.cardTop}>
        <NameAvatar
          name={person.full_name}
          photo={getMediaUrl(person.photo_url)}
        />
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
        {attention ? <StatusBadge status={attention} /> : null}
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
      {canManage ? (
        <EntityActions
          onView={actions.onView}
          onEdit={actions.onEdit}
          onDelete={actions.onDelete}
          onReactivate={actions.onRestore}
        />
      ) : null}
    </TouchableOpacity>
  );
}

type Pending = { kind: 'delete' | 'restore'; person: EducardStaff } | null;

/** The EduCard team. Agents' teams hold admins and agents only; only admins see deleted staff. */
export default function TeamScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { isAdmin } = usePlatformRole();
  const myId = useAuthStore(state => state.user?.public_id);
  const controls = useListControls();
  const { search, chip } = controls;
  const params = useMemo(
    () => ({ search, ...chipParams(chip) }),
    [search, chip],
  );
  const query = useStaffPages(params);
  const remove = useDeleteStaff();
  const restore = useRestoreStaff();
  const [pending, setPending] = useState<Pending>(null);
  const deletedView = chip === DELETED;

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
    ...(isAdmin ? [{ value: DELETED, label: 'Deleted' }] : []),
  ];

  /**
   * Actions follow the person, not the filter, since rows of the last filter stay while
   * the new one loads. Nobody deletes their own account.
   */
  const rowActions = (person: EducardStaff): RowActions => {
    const onView = () =>
      navigation.navigate('PlatformStaffMember', { id: person.public_id });
    if (!isAdmin) {
      return { onView };
    }
    if (person.is_deleted) {
      return {
        onView,
        onRestore: () => setPending({ kind: 'restore', person }),
      };
    }
    return {
      onView,
      onEdit: () =>
        navigation.navigate('PlatformStaffEditor', { id: person.public_id }),
      onDelete:
        person.public_id === myId
          ? undefined
          : () => setPending({ kind: 'delete', person }),
    };
  };

  const close = () => setPending(null);
  const confirm = () => {
    if (!pending) {
      return;
    }
    const mutation = pending.kind === 'delete' ? remove : restore;
    mutation.mutate(pending.person.public_id, { onSuccess: close });
  };
  const isDelete = pending?.kind === 'delete';
  const verb = isDelete ? 'Delete' : 'Restore';

  return (
    <>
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
        filterLabel="Show"
        chip={chip}
        onChip={controls.setChip}
        query={query}
        keyOf={person => person.public_id}
        renderItem={person => (
          <StaffRow
            person={person}
            actions={rowActions(person)}
            canManage={isAdmin}
          />
        )}
        noun={deletedView ? 'deleted staff member' : 'staff member'}
        emptyIcon={<Users size={40} color="#94a3b8" />}
        emptyMessage={deletedView ? 'No deleted staff' : 'Nobody found'}
        errorMessage="Could not load the staff"
      />
      {pending ? (
        <ConfirmDialog
          visible
          title={`${verb} ${pending.person.full_name}?`}
          message={
            isDelete
              ? 'They can no longer sign in and move to Deleted staff. You can restore them later.'
              : 'They come back to the staff list and can sign in again.'
          }
          confirmText={verb}
          confirmVariant={isDelete ? 'danger' : 'success'}
          isLoading={remove.isPending || restore.isPending}
          onCancel={close}
          onConfirm={confirm}
        />
      ) : null}
    </>
  );
}
