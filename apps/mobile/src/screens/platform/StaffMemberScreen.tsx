/**
 * One EduCard staff member, view only: who they are, the schools they look after, their
 * role and reporting line. Admins edit from "Edit profile"; deactivate, delete and
 * restore live in the ⋮ menu so they are never one tap away.
 */

import {
  countOf,
  formatRelative,
  getGenderLabel,
  staffStatus,
  type EducardStaff,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Mail,
  Pencil,
  Power,
  RotateCcw,
  School,
  StickyNote,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/common';
import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { getMediaUrl } from '@/constants/config';
import {
  InfoRow,
  NameAvatar,
  OverflowMenu,
  Section,
  StatusBadge,
  TONE_COLORS,
  useDeleteStaff,
  usePlatformRole,
  useResendStaffInvite,
  useRestoreStaff,
  useSetStaffActive,
  useStaffMember,
  type OverflowAction,
} from '@/features/platform';
import {
  PLATFORM_GRADIENT,
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { formatDate } from '@/features/store';
import { useAuthStore } from '@/lib/auth-store';
import { LinearGradient } from '@/lib/linear-gradient';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { headerStyles, layoutStyles } from '@/styles';

type Decision = 'delete' | 'restore' | 'deactivate' | 'activate';

const DECISION_COPY: Record<
  Decision,
  {
    title: string;
    message: string;
    confirm: string;
    variant: 'danger' | 'warning' | 'success';
  }
> = {
  delete: {
    title: 'Delete {name}?',
    message:
      'They can no longer sign in and move to Deleted staff. You can restore them later.',
    confirm: 'Delete',
    variant: 'danger',
  },
  restore: {
    title: 'Restore {name}?',
    message: 'They come back to the staff list and can sign in again.',
    confirm: 'Restore',
    variant: 'success',
  },
  deactivate: {
    title: 'Deactivate {name}?',
    message: 'They can no longer sign in until you activate them again.',
    confirm: 'Deactivate',
    variant: 'warning',
  },
  activate: {
    title: 'Activate {name}?',
    message: 'They can sign in again.',
    confirm: 'Activate',
    variant: 'success',
  },
};

/** Deleted first, then the account's sign-in state. */
function headerStatus(staff: EducardStaff) {
  if (staff.is_deleted) {
    return { tone: 'rose' as const, label: 'Deleted' };
  }
  return staffStatus(staff, 'Waiting to set password');
}

function Hero({
  staff,
  right,
}: Readonly<{ staff: EducardStaff; right?: ReactNode }>) {
  const navigation = useNavigation();
  return (
    <LinearGradient colors={PLATFORM_GRADIENT} style={headerStyles.header}>
      <View style={headerStyles.circle1} pointerEvents="none" />
      <View style={headerStyles.circle2} pointerEvents="none" />
      <View style={headerStyles.content}>
        <View style={headerStyles.topRow}>
          <TouchableOpacity
            style={headerStyles.backBtn}
            onPress={() => navigation.canGoBack() && navigation.goBack()}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.flex} />
          {right}
        </View>
        <View style={styles.heroRow}>
          <View style={styles.avatarRing}>
            <NameAvatar
              name={staff.full_name}
              photo={getMediaUrl(staff.photo_url)}
              size={64}
            />
          </View>
          <View style={platformStyles.cardBody}>
            <Text style={styles.heroName} numberOfLines={1}>
              {staff.full_name}
            </Text>
            <Text style={styles.heroMeta} numberOfLines={1}>
              {[staff.role_label, staff.username].filter(Boolean).join(' · ')}
            </Text>
            <View style={styles.heroBadge}>
              <StatusBadge status={headerStatus(staff)} />
            </View>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

/** A tinted notice with an optional button (deleted, invite pending, inactive). */
function Notice({
  tone,
  text,
  action,
}: Readonly<{
  tone: 'rose' | 'amber' | 'slate';
  text: string;
  action?: { label: string; onPress: () => void; busy?: boolean };
}>) {
  const colors = TONE_COLORS[tone];
  return (
    <View
      style={[
        styles.notice,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.noticeText, { color: colors.text }]}>{text}</Text>
      {action ? (
        <TouchableOpacity
          style={[styles.noticeButton, { borderColor: colors.border }]}
          disabled={action.busy}
          onPress={action.onPress}
        >
          <Text style={[styles.noticeButtonText, { color: colors.text }]}>
            {action.label}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function SchoolsManaged({ staff }: Readonly<{ staff: EducardStaff }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const count = staff.assigned_organization_count;
  const territories = staff.profile?.territories.map(item => item.name) ?? [];
  const tone = TONE_COLORS.teal;
  return (
    <Section title="Schools managed" icon={School} iconColor={tone.text}>
      <TouchableOpacity
        style={[styles.schoolsCard, { borderColor: tone.border }]}
        disabled={count === 0}
        onPress={() =>
          navigation.navigate('PlatformAgentSchools', {
            agent: staff.public_id,
            name: staff.full_name,
          })
        }
      >
        <View style={[styles.schoolsIcon, { backgroundColor: tone.bg }]}>
          <School size={20} color={tone.text} />
        </View>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title}>{countOf(count, 'school')}</Text>
          <Text style={platformStyles.meta}>
            {count ? 'Assigned to them' : 'No schools assigned yet'}
          </Text>
        </View>
        {count ? (
          <View style={styles.viewAll}>
            <Text style={styles.viewAllText}>View all</Text>
            <ChevronRight size={16} color={PLATFORM_PRIMARY} />
          </View>
        ) : null}
      </TouchableOpacity>
      {territories.length ? (
        <Text style={platformStyles.meta}>
          Covers {territories.join(', ')}.
        </Text>
      ) : null}
    </Section>
  );
}

function Profile({ staff }: Readonly<{ staff: EducardStaff }>) {
  const profile = staff.profile;
  const territories = profile?.territories.map(item => item.name) ?? [];
  // Agents own schools; anyone else shows the block only if schools were left with them.
  const ownsSchools =
    staff.role === 'educard_agent' || staff.assigned_organization_count > 0;
  return (
    <>
      {ownsSchools ? <SchoolsManaged staff={staff} /> : null}

      <Section
        title="Personal details"
        icon={UserRound}
        iconColor={TONE_COLORS.violet.text}
      >
        <InfoRow label="Username" value={staff.username} />
        <InfoRow label="First name" value={staff.first_name} />
        <InfoRow label="Last name" value={staff.last_name} />
        <InfoRow label="Employee code" value={profile?.employee_code} />
        <InfoRow label="Email" value={staff.email} />
        <InfoRow label="Phone" value={staff.phone} />
        <InfoRow label="Gender" value={getGenderLabel(staff.gender)} />
        <InfoRow
          label="Joined"
          value={
            profile?.joining_date ? formatDate(profile.joining_date) : null
          }
        />
      </Section>

      <Section
        title="Role & assignment"
        icon={Briefcase}
        iconColor={TONE_COLORS.blue.text}
      >
        <InfoRow label="Role" value={staff.role_label} />
        <InfoRow label="Designation" value={profile?.designation?.name} />
        <InfoRow
          label="Supervisor"
          value={staff.supervisor?.full_name ?? 'None'}
        />
        <InfoRow
          label={territories.length > 1 ? 'Territories' : 'Territory'}
          value={territories.join(', ') || 'None'}
        />
        {staff.direct_report_count ? (
          <InfoRow label="Direct reports" value={staff.direct_report_count} />
        ) : null}
      </Section>

      {profile?.notes ? (
        <Section
          title="Notes"
          icon={StickyNote}
          iconColor={TONE_COLORS.amber.text}
        >
          <Text style={platformStyles.body}>{profile.notes}</Text>
        </Section>
      ) : null}
    </>
  );
}

/** The ⋮ menu: restore a deleted person, or resend the invite, switch sign-in and delete. */
function staffMenu(
  staff: EducardStaff,
  {
    isAdmin,
    canManage,
    decide,
    resend,
  }: {
    isAdmin: boolean;
    canManage: boolean;
    decide: (decision: Decision) => void;
    resend: () => void;
  },
): OverflowAction[] {
  if (staff.is_deleted) {
    return isAdmin
      ? [
          {
            key: 'restore',
            label: 'Restore staff member',
            icon: RotateCcw,
            tone: 'emerald',
            onPress: () => decide('restore'),
          },
        ]
      : [];
  }
  const menu: OverflowAction[] = [];
  if (isAdmin && staff.invite_pending && staff.is_active) {
    menu.push({
      key: 'resend',
      label: 'Resend set-password email',
      icon: Mail,
      tone: 'blue',
      onPress: resend,
    });
  }
  if (canManage) {
    menu.push(
      {
        key: 'active',
        label: staff.is_active ? 'Deactivate sign-in' : 'Activate sign-in',
        icon: Power,
        tone: staff.is_active ? 'amber' : 'emerald',
        onPress: () => decide(staff.is_active ? 'deactivate' : 'activate'),
      },
      {
        key: 'delete',
        label: 'Delete staff member',
        icon: Trash2,
        destructive: true,
        onPress: () => decide('delete'),
      },
    );
  }
  return menu;
}

/** The one thing worth flagging at the top: deleted, sign-in off or invite not used. */
function StaffNotice({
  staff,
  isAdmin,
  resending,
  onRestore,
  onResend,
}: Readonly<{
  staff: EducardStaff;
  isAdmin: boolean;
  resending: boolean;
  onRestore: () => void;
  onResend: () => void;
}>) {
  if (staff.is_deleted) {
    const when = formatRelative(staff.deleted_at);
    return (
      <Notice
        tone="rose"
        text={`Deleted ${when}. They cannot sign in.`}
        action={isAdmin ? { label: 'Restore', onPress: onRestore } : undefined}
      />
    );
  }
  if (!staff.is_active) {
    return (
      <Notice tone="slate" text="Sign-in is switched off for this account." />
    );
  }
  if (staff.invite_pending) {
    return (
      <Notice
        tone="amber"
        text="They have not set a password yet. The emailed link is valid for 72 hours."
        action={
          isAdmin
            ? { label: 'Resend', busy: resending, onPress: onResend }
            : undefined
        }
      />
    );
  }
  return null;
}

/** Still loading, or the staff member could not be found. */
function StaffMemberFallback({
  isLoading,
  onBack,
  onRetry,
}: Readonly<{ isLoading: boolean; onBack: () => void; onRetry: () => void }>) {
  return (
    <View style={layoutStyles.container}>
      <LinearGradient colors={PLATFORM_GRADIENT} style={headerStyles.header}>
        <TouchableOpacity
          style={headerStyles.backBtn}
          onPress={onBack}
          accessibilityLabel="Back"
        >
          <ChevronLeft size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>
      {isLoading ? (
        <LoadingState color={PLATFORM_PRIMARY} />
      ) : (
        <ErrorState message="Staff member not found" onRetry={onRetry} />
      )}
    </View>
  );
}

export default function StaffMemberScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformStaffMember'>>();
  const insets = useSafeAreaInsets();
  const { isAdmin } = usePlatformRole();
  const myId = useAuthStore(state => state.user?.public_id);
  const {
    data: staff,
    isLoading,
    isRefetching,
    refetch,
  } = useStaffMember(params.id);
  const remove = useDeleteStaff();
  const restore = useRestoreStaff();
  const setActive = useSetStaffActive();
  const resend = useResendStaffInvite();
  const [decision, setDecision] = useState<Decision | null>(null);

  if (isLoading || !staff) {
    return (
      <StaffMemberFallback
        isLoading={isLoading}
        onBack={() => navigation.goBack()}
        onRetry={() => void refetch()}
      />
    );
  }

  const deleted = staff.is_deleted;
  const resendInvite = () => resend.mutate(staff.public_id);
  const menu = staffMenu(staff, {
    isAdmin,
    canManage: isAdmin && staff.public_id !== myId,
    decide: setDecision,
    resend: resendInvite,
  });

  const busy = remove.isPending || restore.isPending || setActive.isPending;
  const close = () => setDecision(null);
  const confirm = () => {
    if (decision === 'delete') {
      remove.mutate(staff.public_id, {
        onSuccess: () => {
          close();
          navigation.goBack();
        },
      });
    } else if (decision === 'restore') {
      restore.mutate(staff.public_id, { onSuccess: close });
    } else if (decision) {
      setActive.mutate(
        { id: staff.public_id, active: decision === 'activate' },
        { onSuccess: close },
      );
    }
  };
  const copy = decision ? DECISION_COPY[decision] : null;

  return (
    <View style={layoutStyles.container}>
      <Hero
        staff={staff}
        right={
          <View style={styles.headerActions}>
            {isAdmin && !deleted ? (
              <TouchableOpacity
                style={styles.editPill}
                onPress={() =>
                  navigation.navigate('PlatformStaffEditor', {
                    id: staff.public_id,
                  })
                }
              >
                <Pencil size={14} color="#fff" />
                <Text style={styles.editPillText}>Edit profile</Text>
              </TouchableOpacity>
            ) : null}
            {menu.length ? (
              <OverflowMenu actions={menu} title={staff.full_name} />
            ) : null}
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={[
          platformStyles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
          />
        }
      >
        <StaffNotice
          staff={staff}
          isAdmin={isAdmin}
          resending={resend.isPending}
          onRestore={() => setDecision('restore')}
          onResend={resendInvite}
        />

        <Profile staff={staff} />
      </ScrollView>

      {copy ? (
        <ConfirmDialog
          visible
          title={copy.title.replace('{name}', staff.full_name)}
          message={copy.message}
          confirmText={copy.confirm}
          confirmVariant={copy.variant}
          isLoading={busy}
          onCancel={close}
          onConfirm={confirm}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  editPillText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 14,
  },
  avatarRing: {
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  heroName: { fontSize: 20, fontWeight: '800', color: '#fff' },
  heroMeta: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroBadge: { marginTop: 6 },
  notice: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: '600' },
  noticeButton: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  noticeButtonText: { fontSize: 12, fontWeight: '700' },
  schoolsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  schoolsIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewAllText: { color: PLATFORM_PRIMARY, fontSize: 13, fontWeight: '700' },
});
