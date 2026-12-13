/**
 * One school: status, how far it has set up, contacts and registration details.
 * EduCard admins approve or reject it and set its territory and agent.
 */

import {
  agentFit,
  agentSummary,
  formatNumber,
  formatRelative,
  humanize,
  organizationDecisionCopy,
  schoolStatus,
  sortAgentsForTerritory,
  territoryOptions,
  type OrganizationDecision,
  type PlatformOrganizationDetail,
} from '@educard/shared';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { ReasonDialog } from '@/components/common/ReasonDialog';
import { SearchableSelect } from '@/components/ui';
import {
  InfoRow,
  PlatformDetailScreen,
  Section,
  StatusBadge,
  ToneBadge,
  useActiveAgents,
  useApproveOrganization,
  useAssignAgent,
  useOrganization,
  usePlatformRole,
  useRejectOrganization,
  useTerritories,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import { formatCurrency } from '@/features/store';
import type { SharedStackParamList } from '@/navigation/types';

const NONE = '';

/** Territory and agent: agents covering the territory are listed first. */
function AgentSection({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  const current = school.assigned_agent?.public_id ?? NONE;
  const currentTerritory = school.territory?.public_id ?? NONE;
  const [agent, setAgent] = useState(current);
  const [territory, setTerritory] = useState(currentTerritory);
  const { data: territories = [], isLoading: loadingTerritories } =
    useTerritories();
  const { data: agents, isLoading: loadingAgents } = useActiveAgents();
  const assign = useAssignAgent();

  // Pick up the saved values after a save or a refresh.
  useEffect(() => {
    setAgent(current);
    setTerritory(currentTerritory);
  }, [current, currentTerritory]);

  const agentOptions = useMemo(
    () =>
      sortAgentsForTerritory(agents?.data ?? [], territory).map(person => ({
        value: person.public_id,
        label: `${person.full_name} · ${agentSummary(person)}`,
      })),
    [agents, territory],
  );
  const fit = agentFit(
    agents?.data.find(person => person.public_id === agent),
    territory,
  );
  const changed = agent !== current || territory !== currentTerritory;
  const save = (value: string | null) =>
    assign.mutate({
      id: school.public_id,
      agent: value,
      territory: territory || null,
    });

  return (
    <Section
      title="Agent & territory"
      hint="The agent looks after complaints, shipments and enrollments for this school."
    >
      <SearchableSelect
        label="Territory"
        options={territoryOptions(territories)}
        value={territory}
        onValueChange={setTerritory}
        placeholder="Choose a territory"
        loading={loadingTerritories}
      />
      <SearchableSelect
        label="EduCard agent"
        options={agentOptions}
        value={agent}
        onValueChange={setAgent}
        placeholder="Choose an agent"
        searchPlaceholder="Search by name, code or territory"
        emptyText="No active agents. Add one under EduCard staff."
        loading={loadingAgents}
      />
      {fit ? <StatusBadge status={fit} /> : null}
      <View style={platformStyles.actions}>
        <TouchableOpacity
          style={[platformStyles.button, !changed && platformStyles.disabled]}
          disabled={!changed || assign.isPending}
          onPress={() => save(agent || null)}
        >
          <Text style={platformStyles.buttonText}>Save</Text>
        </TouchableOpacity>
        {current ? (
          <TouchableOpacity
            style={platformStyles.dangerButton}
            disabled={assign.isPending}
            onPress={() => save(null)}
          >
            <Text style={platformStyles.dangerButtonText}>Remove agent</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </Section>
  );
}

function OverviewSection({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  const { overview } = school;
  const { students } = overview;
  const expected = students.expected
    ? ` of ${formatNumber(students.expected)}`
    : '';
  return (
    <Section title="Overview">
      <InfoRow
        label="Students added"
        value={`${formatNumber(students.added)}${expected}${
          students.fill_percent === null ? '' : ` (${students.fill_percent}%)`
        }`}
      />
      <InfoRow
        label="Students in a class"
        value={formatNumber(students.with_class)}
      />
      <InfoRow label="Teachers" value={formatNumber(overview.teachers)} />
      <InfoRow label="Classes" value={formatNumber(overview.classes)} />
      <InfoRow label="Subjects" value={formatNumber(overview.subjects)} />
      <InfoRow
        label="Staff accounts"
        value={formatNumber(overview.staff_accounts)}
      />
      <InfoRow
        label="Orders"
        value={`${formatNumber(overview.orders.total)} (${formatNumber(
          overview.orders.open,
        )} open) · ${formatCurrency(overview.orders.spend)}`}
      />
      <InfoRow
        label="Open tickets"
        value={`${formatNumber(overview.feedback.open)} (${formatNumber(
          overview.feedback.complaints_open,
        )} complaints)`}
      />
      <InfoRow
        label="Last activity"
        value={formatRelative(overview.last_activity_at)}
      />
    </Section>
  );
}

function ContactSection({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  const { address, principal } = school;
  return (
    <Section title="Contact">
      <InfoRow label="Email" value={school.email} />
      <InfoRow label="Phone" value={school.phone} />
      <InfoRow label="Website" value={school.website_url} />
      <InfoRow
        label="Principal"
        value={principal?.full_name ?? school.principal_name}
      />
      <InfoRow label="Principal's phone" value={principal?.phone} />
      <InfoRow label="Principal's email" value={principal?.email} />
      <InfoRow
        label="Address"
        value={
          address
            ? [
                address.street_address,
                address.address_line_2,
                address.city,
                address.state,
                address.zip_code,
              ]
                .filter(Boolean)
                .join(', ')
            : null
        }
      />
    </Section>
  );
}

function RegistrationSection({
  school,
}: Readonly<{ school: PlatformOrganizationDetail }>) {
  return (
    <Section title="Registration">
      <InfoRow label="Type" value={humanize(school.organization_type)} />
      <InfoRow label="Board" value={humanize(school.board_affiliation)} />
      <InfoRow label="Declared students" value={school.approx_student_count} />
      <InfoRow label="Legal entity" value={school.legal_entity} />
      <InfoRow label="Registration number" value={school.registration_number} />
      <InfoRow label="Registered" value={formatRelative(school.created_at)} />
      <InfoRow
        label="Approved"
        value={
          school.approved_at
            ? `${formatRelative(school.approved_at)} by ${
                school.approved_by_name || '—'
              }`
            : null
        }
      />
      <InfoRow label="Approval note" value={school.approval_reason} />
      <InfoRow
        label="Rejected"
        value={
          school.rejected_at
            ? `${formatRelative(school.rejected_at)} by ${
                school.rejected_by_name || '—'
              }`
            : null
        }
      />
      <InfoRow label="Reason" value={school.rejection_reason} />
    </Section>
  );
}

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
  const [decision, setDecision] = useState<OrganizationDecision | null>(null);

  const place = [school?.city, school?.state].filter(Boolean).join(', ');
  const copy = organizationDecisionCopy(
    decision ?? 'approve',
    school?.name ?? '',
  );
  const status = school?.approval_status;

  return (
    <PlatformDetailScreen
      title={school?.name ?? 'School'}
      subtitle={place || undefined}
      isLoading={isLoading}
      notFound={!school}
      notFoundMessage="School not found. It may have been removed, or it is not one of your schools."
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {school ? (
        <>
          <View style={platformStyles.badges}>
            <StatusBadge status={schoolStatus(school)} />
            <ToneBadge
              tone="teal"
              label={school.territory?.name ?? 'No territory'}
            />
            <ToneBadge
              tone={school.assigned_agent ? 'violet' : 'amber'}
              label={school.assigned_agent?.full_name ?? 'No agent'}
            />
          </View>

          {isAdmin ? (
            <View style={platformStyles.actions}>
              {status === 'approved' ? null : (
                <TouchableOpacity
                  style={platformStyles.button}
                  onPress={() => setDecision('approve')}
                >
                  <Text style={platformStyles.buttonText}>Approve</Text>
                </TouchableOpacity>
              )}
              {status === 'rejected' ? null : (
                <TouchableOpacity
                  style={platformStyles.dangerButton}
                  onPress={() => setDecision('reject')}
                >
                  <Text style={platformStyles.dangerButtonText}>Reject</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}

          <OverviewSection school={school} />
          {isAdmin ? <AgentSection school={school} /> : null}
          <ContactSection school={school} />
          <RegistrationSection school={school} />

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
