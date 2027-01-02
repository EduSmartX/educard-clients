/**
 * One school, in three tabs: Overview (key numbers, its orders and tickets, the agent),
 * Academics (teachers, classes, subjects, students) and Agent & info (territory, agent,
 * contact and registration). The page only shows information: EduCard admins change
 * the agent on its own edit screen, and approve / reject from the ⋮ menu. Contact and
 * registration details belong to the school, so only its own admin edits them.
 */

import {
  SCHOOL_DATA_PRIVACY_NOTE,
  SCHOOL_RESOURCE_COPY,
  SCHOOL_RESOURCES,
  formatDateTime,
  formatNumber,
  formatRelative,
  humanize,
  organizationDecisionCopy,
  schoolStatus,
  type OrganizationDecision,
  type PlatformOrganizationDetail,
  type PlatformTone,
  type SchoolResource,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  DoorOpen,
  FileText,
  GraduationCap,
  Hash,
  Landmark,
  Info,
  Mail,
  MapPin,
  MessageSquareWarning,
  Package,
  Pencil,
  Phone,
  Presentation,
  ScrollText,
  ShieldCheck,
  UserRound,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ReasonDialog } from '@/components/common/ReasonDialog';
import {
  OverflowMenu,
  PillTabs,
  PlatformDetailScreen,
  Section,
  StatusBadge,
  TONE_COLORS,
  ToneBadge,
  useApproveOrganization,
  useOrganization,
  usePlatformRole,
  useRejectOrganization,
  type OverflowAction,
  type PillTab,
} from '@/features/platform';
import {
  PLATFORM_SOFT_TEXT,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { formatCurrency } from '@/features/store';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

type Tab = 'overview' | 'academics' | 'info';

const TABS: PillTab<Tab>[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'academics', label: 'Academics' },
  { value: 'info', label: 'Agent & info' },
];

const RESOURCE_ICONS: Record<SchoolResource, LucideIcon> = {
  teachers: Presentation,
  classes: DoorOpen,
  subjects: BookOpen,
  students: GraduationCap,
};

/** Icon colour per Agent & info section. */
const SECTION_ICON = {
  agent: TONE_COLORS.violet.text,
  contact: TONE_COLORS.teal.text,
  registration: TONE_COLORS.blue.text,
};

/** Each data set keeps its colour on the KPI tiles and the Academics rows. */
const RESOURCE_TONES: Record<SchoolResource, PlatformTone> = {
  teachers: 'teal',
  classes: 'blue',
  subjects: 'violet',
  students: 'amber',
};

/** How many of each the overview counted. */
function resourceCount(
  school: PlatformOrganizationDetail,
  resource: SchoolResource,
): number {
  const { overview } = school;
  const counts: Record<SchoolResource, number> = {
    teachers: overview.teachers,
    classes: overview.classes,
    subjects: overview.subjects,
    students: overview.students.added,
  };
  return counts[resource];
}

function fullAddress(school: PlatformOrganizationDetail): string | null {
  const { address } = school;
  if (!address) {
    return null;
  }
  return [
    address.street_address,
    address.address_line_2,
    address.city,
    address.state,
    address.zip_code,
  ]
    .filter(Boolean)
    .join(', ');
}

function agentLabel(school: PlatformOrganizationDetail): string | null {
  const agent = school.assigned_agent;
  if (!agent) {
    return null;
  }
  return agent.employee_code
    ? `${agent.full_name} · ${agent.employee_code}`
    : agent.full_name;
}

// Pieces --------------------------------------------------------------------------

/** A key number on a light tint of its own colour. */
function Kpi({
  label,
  value,
  caption,
  tone,
  icon: Icon,
}: Readonly<{
  label: string;
  value: number;
  caption?: string;
  tone: PlatformTone;
  icon: LucideIcon;
}>) {
  const colors = TONE_COLORS[tone];
  return (
    <View
      style={[
        styles.kpi,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <View style={styles.kpiTop}>
        <Text style={styles.kpiLabel}>{label}</Text>
        <View style={styles.kpiIcon}>
          <Icon size={16} color={colors.text} />
        </View>
      </View>
      <Text style={[styles.kpiValue, { color: colors.text }]}>
        {formatNumber(value)}
      </Text>
      {caption ? <Text style={styles.kpiCaption}>{caption}</Text> : null}
    </View>
  );
}

/**
 * A card that opens a list (orders, tickets, school data): a coloured accent on the
 * left and a tinted icon, as on the dashboard's "Needs attention" rows.
 */
function LinkRow({
  icon: Icon,
  tone = 'slate',
  title,
  detail,
  onPress,
  right,
}: Readonly<{
  icon?: LucideIcon;
  tone?: PlatformTone;
  title: string;
  detail: string;
  onPress?: () => void;
  /** Replaces the chevron, e.g. an Edit button. */
  right?: ReactNode;
}>) {
  const colors = TONE_COLORS[tone];
  const chevron = onPress ? <ChevronRight size={18} color="#94a3b8" /> : null;
  const body = (
    <>
      {Icon ? (
        <View style={[styles.linkIcon, { backgroundColor: colors.bg }]}>
          <Icon size={18} color={colors.text} />
        </View>
      ) : null}
      <View style={platformStyles.cardBody}>
        <Text style={platformStyles.title}>{title}</Text>
        <Text style={styles.linkDetail}>{detail}</Text>
      </View>
      {right ?? chevron}
    </>
  );
  const style = [styles.link, { borderLeftColor: colors.border }];
  return onPress ? (
    <TouchableOpacity
      style={style}
      onPress={onPress}
      accessibilityRole="button"
    >
      {body}
    </TouchableOpacity>
  ) : (
    <View style={style}>{body}</View>
  );
}

/** A label / value line with a coloured icon; nothing when the value is empty. */
function IconRow({
  icon: Icon,
  label,
  value,
  color = '#64748b',
}: Readonly<{
  icon: LucideIcon;
  label: string;
  value?: string | number | null;
  color?: string;
}>) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return (
    <View style={platformStyles.row}>
      <View style={styles.iconLabel}>
        <Icon size={15} color={color} />
        <Text style={platformStyles.rowLabel}>{label}</Text>
      </View>
      <Text style={platformStyles.rowValue}>{String(value)}</Text>
    </View>
  );
}

/** Board names are acronyms (CBSE, ICSE, IB); longer ones read as words. */
function boardLabel(board: string | null | undefined): string | null {
  if (!board) {
    return null;
  }
  return board.length <= 5 ? board.toUpperCase() : humanize(board);
}

/** Icon, small label above a bold value, and an optional action button. */
function StackedRow({
  icon: Icon,
  label,
  value,
  color,
  action,
}: Readonly<{
  icon: LucideIcon;
  label: string;
  value?: string | null;
  color: string;
  action?: { label: string; icon?: LucideIcon; onPress: () => void };
}>) {
  if (!value) {
    return null;
  }
  const ActionIcon = action?.icon;
  return (
    <View style={styles.stacked}>
      <Icon size={18} color={color} style={styles.stackedIcon} />
      <View style={platformStyles.cardBody}>
        <Text style={styles.stackedLabel}>{label}</Text>
        <Text style={styles.stackedValue} selectable>
          {value}
        </Text>
      </View>
      {action ? (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={`${action.label} ${label}`}
        >
          {ActionIcon ? <ActionIcon size={15} color={color} /> : null}
          <Text style={[styles.actionText, { color }]}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/** One registration row: icon and label on the left, value (or chip) on the right. */
function GridItem({
  icon: Icon,
  label,
  value,
  chip = false,
}: Readonly<{
  icon: LucideIcon;
  label: string;
  value?: string | number | null;
  chip?: boolean;
}>) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return (
    <View style={styles.gridItem}>
      <Icon size={18} color={SECTION_ICON.registration} />
      <Text style={styles.gridLabel}>{label}</Text>
      {chip ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{String(value)}</Text>
        </View>
      ) : (
        <Text style={styles.gridValue} selectable>
          {String(value)}
        </Text>
      )}
    </View>
  );
}

/** Who approved or rejected the school, with the date and time under the name. */
function DecisionBox({
  approved,
  by,
  at,
  note,
  noteLabel,
}: Readonly<{
  approved: boolean;
  by: string | null | undefined;
  at: string;
  note?: string | null;
  noteLabel: string;
}>) {
  const tone = TONE_COLORS[approved ? 'emerald' : 'rose'];
  const Icon = approved ? CheckCircle2 : XCircle;
  return (
    <View
      style={[
        styles.decision,
        { borderColor: tone.border, backgroundColor: tone.bg },
      ]}
    >
      <View style={styles.decisionTop}>
        <Icon size={20} color={tone.text} />
        <Text style={styles.decisionLabel}>
          {approved ? 'Approved by' : 'Rejected by'}
        </Text>
        <View style={styles.decisionWho}>
          <Text style={styles.decisionName}>{by || '—'}</Text>
          <Text style={styles.decisionTime}>{formatDateTime(at)}</Text>
        </View>
      </View>
      {note ? (
        <View style={[styles.decisionNote, { borderTopColor: tone.border }]}>
          <Text style={styles.decisionNoteLabel}>{noteLabel}</Text>
          <Text style={styles.decisionNoteText}>{note}</Text>
        </View>
      ) : null}
    </View>
  );
}

function openMap(address: string) {
  void Linking.openURL(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address,
    )}`,
  );
}

function EditButton({
  label,
  onPress,
}: Readonly<{ label: string; onPress: () => void }>) {
  return (
    <TouchableOpacity
      style={styles.editButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Pencil size={16} color={PLATFORM_SOFT_TEXT} />
    </TouchableOpacity>
  );
}

// Tabs ----------------------------------------------------------------------------

function OverviewTab({
  school,
  canEditAgent,
  onApprove,
}: Readonly<{
  school: PlatformOrganizationDetail;
  canEditAgent: boolean;
  onApprove: (() => void) | null;
}>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const { overview } = school;
  const { students } = overview;
  const studentCaption = students.expected
    ? `of ${formatNumber(students.expected)} expected`
    : `${formatNumber(students.with_class)} in a class`;
  const scope = { id: school.public_id, name: school.name };

  return (
    <>
      {onApprove ? (
        <View style={styles.pending}>
          <Clock size={18} color="#b45309" />
          <Text style={styles.pendingText}>
            This school is waiting for approval.
          </Text>
          <TouchableOpacity style={platformStyles.button} onPress={onApprove}>
            <Text style={platformStyles.buttonText}>Approve</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.kpiGrid}>
        <Kpi
          label="Students"
          value={students.added}
          caption={studentCaption}
          tone="amber"
          icon={RESOURCE_ICONS.students}
        />
        <Kpi
          label="Teachers"
          value={overview.teachers}
          tone="teal"
          icon={RESOURCE_ICONS.teachers}
        />
        <Kpi
          label="Classes"
          value={overview.classes}
          tone="blue"
          icon={RESOURCE_ICONS.classes}
        />
        <Kpi
          label="Subjects"
          value={overview.subjects}
          tone="violet"
          icon={RESOURCE_ICONS.subjects}
        />
      </View>

      <LinkRow
        icon={Package}
        tone="amber"
        title="Orders"
        detail={`${formatNumber(overview.orders.total)} (${formatNumber(
          overview.orders.open,
        )} open) · ${formatCurrency(overview.orders.spend)}`}
        onPress={() => navigation.navigate('PlatformSchoolOrders', scope)}
      />
      <LinkRow
        icon={MessageSquareWarning}
        tone="rose"
        title="Open tickets"
        detail={`${formatNumber(overview.feedback.open)} (${formatNumber(
          overview.feedback.complaints_open,
        )} complaints)`}
        onPress={() => navigation.navigate('PlatformSchoolComplaints', scope)}
      />
      <LinkRow
        icon={UserRound}
        tone={school.assigned_agent ? 'violet' : 'amber'}
        title="Assigned agent"
        detail={agentLabel(school) ?? 'No agent assigned yet'}
        right={
          canEditAgent ? (
            <TouchableOpacity
              style={styles.editPill}
              onPress={() =>
                navigation.navigate('PlatformSchoolAgent', {
                  id: school.public_id,
                })
              }
            >
              <Pencil size={14} color={PLATFORM_SOFT_TEXT} />
              <Text style={styles.editPillText}>
                {school.assigned_agent ? 'Edit' : 'Assign'}
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      <Text style={[platformStyles.meta, styles.lastActivity]}>
        Last activity: {formatRelative(overview.last_activity_at)}
      </Text>
    </>
  );
}

function AcademicsTab({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  return (
    <>
      <View style={styles.notice}>
        <Info size={16} color={TONE_COLORS.blue.text} />
        <Text style={styles.noticeText}>{SCHOOL_DATA_PRIVACY_NOTE}</Text>
      </View>
      <Text style={styles.heading}>Academics & school data</Text>
      {SCHOOL_RESOURCES.map(resource => (
        <LinkRow
          key={resource}
          icon={RESOURCE_ICONS[resource]}
          tone={RESOURCE_TONES[resource]}
          title={SCHOOL_RESOURCE_COPY[resource].label}
          detail={formatNumber(resourceCount(school, resource))}
          onPress={() =>
            navigation.navigate('PlatformSchoolData', {
              id: school.public_id,
              name: school.name,
              resource,
            })
          }
        />
      ))}
    </>
  );
}

function InfoTab({
  school,
  canEditAgent,
}: Readonly<{ school: PlatformOrganizationDetail; canEditAgent: boolean }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const { principal } = school;
  const address = fullAddress(school);
  return (
    <>
      <Section
        title="Agent & territory"
        hint="The agent looks after complaints, shipments and enrollments for this school."
        action={
          canEditAgent ? (
            <EditButton
              label="Edit agent and territory"
              onPress={() =>
                navigation.navigate('PlatformSchoolAgent', {
                  id: school.public_id,
                })
              }
            />
          ) : undefined
        }
      >
        <IconRow
          icon={MapPin}
          label="Territory"
          value={school.territory?.name ?? 'Not set'}
          color={SECTION_ICON.agent}
        />
        <IconRow
          icon={UserRound}
          label="EduCard agent"
          value={agentLabel(school) ?? 'Not assigned'}
          color={SECTION_ICON.agent}
        />
      </Section>

      <Section
        title="Contact details"
        hint="Kept up to date by the school's own admin."
        icon={Phone}
        iconColor={SECTION_ICON.contact}
      >
        <StackedRow
          icon={Mail}
          label="Email"
          value={school.email}
          color={SECTION_ICON.contact}
          action={{
            label: 'Email',
            icon: Mail,
            onPress: () => void Linking.openURL(`mailto:${school.email}`),
          }}
        />
        <StackedRow
          icon={Phone}
          label="Phone"
          value={school.phone}
          color={SECTION_ICON.contact}
        />
        <StackedRow
          icon={Info}
          label="Website"
          value={school.website_url}
          color={SECTION_ICON.contact}
        />
        <StackedRow
          icon={MapPin}
          label="Address"
          value={address}
          color={SECTION_ICON.contact}
          action={
            address
              ? { label: 'View map', onPress: () => openMap(address) }
              : undefined
          }
        />
      </Section>

      <Section
        title="Organization details"
        icon={Users}
        iconColor={SECTION_ICON.contact}
      >
        <StackedRow
          icon={UserRound}
          label="Principal"
          value={principal?.full_name ?? school.principal_name}
          color={SECTION_ICON.contact}
        />
        <StackedRow
          icon={Phone}
          label="Principal's phone"
          value={principal?.phone}
          color={SECTION_ICON.contact}
        />
        <StackedRow
          icon={Mail}
          label="Principal's email"
          value={principal?.email}
          color={SECTION_ICON.contact}
        />
      </Section>

      <Section
        title="Registration & status"
        icon={BadgeCheck}
        iconColor={SECTION_ICON.registration}
      >
        <View style={styles.grid}>
          <GridItem icon={Hash} label="School ID" value={school.school_code} />
          <GridItem
            icon={FileText}
            label="Type"
            value={humanize(school.organization_type)}
            chip
          />
          <GridItem
            icon={ShieldCheck}
            label="Board"
            value={boardLabel(school.board_affiliation)}
            chip
          />
          <GridItem
            icon={Users}
            label="Declared students"
            value={
              school.approx_student_count === null ||
              school.approx_student_count === undefined
                ? null
                : formatNumber(school.approx_student_count)
            }
          />
          <GridItem
            icon={Landmark}
            label="Legal entity"
            value={school.legal_entity}
          />
          <GridItem
            icon={ScrollText}
            label="Registration number"
            value={school.registration_number}
          />
          <GridItem
            icon={Clock}
            label="Registered"
            value={school.created_at ? formatDateTime(school.created_at) : null}
          />
        </View>
        {school.approved_at ? (
          <DecisionBox
            approved
            by={school.approved_by_name}
            at={school.approved_at}
            note={school.approval_reason}
            noteLabel="Approval note"
          />
        ) : null}
        {school.rejected_at ? (
          <DecisionBox
            approved={false}
            by={school.rejected_by_name}
            at={school.rejected_at}
            note={school.rejection_reason}
            noteLabel="Reason"
          />
        ) : null}
      </Section>
    </>
  );
}

// Screen --------------------------------------------------------------------------

/** The ⋮ menu: approve or reject, whichever the school is not already. */
function schoolMenu({
  canApprove,
  canReject,
  decide,
}: {
  canApprove: boolean;
  canReject: boolean;
  decide: (decision: OrganizationDecision) => void;
}): OverflowAction[] {
  const menu: OverflowAction[] = [];
  if (canApprove) {
    menu.push({
      key: 'approve',
      label: 'Approve school',
      icon: CheckCircle2,
      tone: 'emerald',
      onPress: () => decide('approve'),
    });
  }
  if (canReject) {
    menu.push({
      key: 'reject',
      label: 'Reject school',
      icon: XCircle,
      destructive: true,
      onPress: () => decide('reject'),
    });
  }
  return menu;
}

/** Status, territory and agent at the top of the page. */
function SchoolBadges({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  return (
    <View style={platformStyles.badges}>
      <StatusBadge status={schoolStatus(school)} />
      <ToneBadge tone="teal" label={school.territory?.name ?? 'No territory'} />
      <ToneBadge
        tone={school.assigned_agent ? 'violet' : 'amber'}
        label={school.assigned_agent?.full_name ?? 'No agent'}
      />
    </View>
  );
}

/**
 * The "waiting for approval" notice is for pending schools only; a rejected one can still
 * be approved from the ⋮ menu.
 */
export default function SchoolDetailScreen() {
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformSchool'>>();
  const { isAdmin } = usePlatformRole();
  const {
    data: school,
    isLoading,
    isRefetching,
    refetch,
  } = useOrganization(params.id);
  const approve = useApproveOrganization();
  const reject = useRejectOrganization();
  const [tab, setTab] = useState<Tab>('overview');
  const [decision, setDecision] = useState<OrganizationDecision | null>(null);

  const place = [school?.school_code, school?.city, school?.state]
    .filter(Boolean)
    .join(' · ');
  const copy = organizationDecisionCopy(
    decision ?? 'approve',
    school?.name ?? '',
  );
  const status = school?.approval_status;
  const canApprove = isAdmin && !!school && status !== 'approved';
  const canReject = isAdmin && !!school && status !== 'rejected';

  const menu = schoolMenu({ canApprove, canReject, decide: setDecision });

  return (
    <PlatformDetailScreen
      title={school?.name ?? 'School'}
      subtitle={place || undefined}
      isLoading={isLoading}
      notFound={!school}
      notFoundMessage="School not found. It may have been removed, or it is not one of your schools."
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      headerRight={
        menu.length > 0 ? (
          <OverflowMenu actions={menu} title={school?.name} />
        ) : undefined
      }
    >
      {school ? (
        <>
          <SchoolBadges school={school} />

          <PillTabs tabs={TABS} value={tab} onChange={setTab} />

          {tab === 'overview' ? (
            <OverviewTab
              school={school}
              canEditAgent={isAdmin}
              onApprove={
                status === 'pending' && canApprove
                  ? () => setDecision('approve')
                  : null
              }
            />
          ) : null}
          {tab === 'academics' ? <AcademicsTab school={school} /> : null}
          {tab === 'info' ? (
            <InfoTab school={school} canEditAgent={isAdmin} />
          ) : null}

          <ReasonDialog
            visible={decision !== null}
            title={copy.title}
            message={copy.description}
            confirmText={copy.confirmLabel}
            placeholder={copy.placeholder}
            required={copy.required}
            destructive={decision === 'reject'}
            isLoading={approve.isPending || reject.isPending}
            onCancel={() => setDecision(null)}
            onConfirm={reason =>
              (decision === 'reject' ? reject : approve).mutate(
                { id: school.public_id, reason },
                { onSuccess: () => setDecision(null) },
              )
            }
          />
        </>
      ) : null}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 2,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  kpiLabel: { fontSize: 13, color: '#475569', fontWeight: '600' },
  kpiValue: { fontSize: 26, fontWeight: '800', color: '#0f172a' },
  kpiCaption: { fontSize: 11, color: '#64748b' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: '#e5e7eb',
    padding: 14,
  },
  linkIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkDetail: { fontSize: 13, color: '#64748b', marginTop: 2 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f5f3ff',
  },
  editPillText: { fontSize: 13, fontWeight: '700', color: PLATFORM_SOFT_TEXT },
  editButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f5f3ff',
  },
  iconLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stacked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  stackedIcon: { alignSelf: 'flex-start', marginTop: 2 },
  stackedLabel: { fontSize: 12, color: '#64748b' },
  stackedValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginTop: 2,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
  },
  actionText: { fontSize: 13, fontWeight: '600' },
  grid: {},
  gridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  gridLabel: { flex: 1, fontSize: 14, color: '#64748b' },
  gridValue: {
    flexShrink: 1,
    maxWidth: '60%',
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  decision: {
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  decisionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  decisionLabel: { flex: 1, fontSize: 13, color: '#475569' },
  decisionWho: { alignItems: 'flex-end' },
  decisionName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  decisionTime: { fontSize: 12, color: '#64748b', marginTop: 2 },
  decisionNote: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    backgroundColor: '#fff',
  },
  decisionNoteLabel: { fontSize: 13, color: '#64748b' },
  decisionNoteText: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    backgroundColor: '#fffbeb',
  },
  pendingText: { flex: 1, fontSize: 13, color: '#92400e', fontWeight: '600' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TONE_COLORS.blue.border,
    backgroundColor: TONE_COLORS.blue.bg,
  },
  noticeText: { flex: 1, fontSize: 13, color: TONE_COLORS.blue.text },
  heading: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  lastActivity: { textAlign: 'center' },
});
