/**
 * One complaint / feedback ticket: what the school reported, who raised it, who works
 * it, and the status + remarks the school sees. Engineers work what they are given;
 * admins and agents also assign it.
 */

import {
  TICKET_STATUS_FLOW,
  TICKET_STATUS_TONES,
  TICKET_TYPE_TONES,
  USER_ROLES,
  formatRelative,
  humanize,
  type PlatformFeedback,
  type PlatformTicketAssignee,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Paperclip } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Linking, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { SearchableSelect } from '@/components/ui';
import {
  InfoRow,
  PlatformDetailScreen,
  Section,
  TONE_COLORS,
  ToneBadge,
  useFeedbackTicket,
  usePlatformRole,
  useTicketAssignees,
  useUpdateFeedback,
} from '@/features/platform';
import {
  PLATFORM_SOFT_TEXT,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { openExternalLink } from '@/lib/open-link';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

const REMARKS_LIMIT = 2000;
const UNASSIGNED = '__unassigned__';

/** Status choice + remarks the school sees; saved together. */
function ResponseSection({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const [status, setStatus] = useState(ticket.status);
  const [remarks, setRemarks] = useState(ticket.admin_remarks ?? '');
  const update = useUpdateFeedback();
  // The values last loaded from the server, and the ones last sent with Save.
  const loadedRef = useRef({
    status: ticket.status,
    remarks: ticket.admin_remarks ?? '',
  });
  const sentRef = useRef<{ status: string; remarks: string } | null>(null);

  // Pick up the saved values after a save or a refresh, but only for a field not edited
  // since (typing on while a save runs keeps the newer text).
  useEffect(() => {
    const next = { status: ticket.status, remarks: ticket.admin_remarks ?? '' };
    const loaded = loadedRef.current;
    const sent = sentRef.current;
    setStatus(current =>
      current === loaded.status || current === sent?.status
        ? next.status
        : current,
    );
    setRemarks(current =>
      current === loaded.remarks || current === sent?.remarks
        ? next.remarks
        : current,
    );
    loadedRef.current = next;
  }, [ticket.status, ticket.admin_remarks]);

  const changed =
    status !== ticket.status || remarks !== (ticket.admin_remarks ?? '');

  return (
    <Section
      title="Response"
      hint="Move the ticket along and tell the school what was done."
    >
      <View style={platformStyles.actions}>
        {TICKET_STATUS_FLOW.map(value => {
          const colors = TONE_COLORS[TICKET_STATUS_TONES[value] ?? 'slate'];
          const selected = status === value;
          return (
            <TouchableOpacity
              key={value}
              style={[
                platformStyles.choiceButton,
                selected && {
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setStatus(value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text
                style={[
                  platformStyles.choiceButtonText,
                  selected && { color: colors.text },
                ]}
              >
                {humanize(value)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TextInput
        style={[platformStyles.input, platformStyles.inputMultiline]}
        multiline
        maxLength={REMARKS_LIMIT}
        value={remarks}
        onChangeText={setRemarks}
        placeholder="What was done, or what happens next"
      />
      <Text style={platformStyles.meta}>
        The school sees these remarks with the ticket status. {remarks.length}/
        {REMARKS_LIMIT}
      </Text>
      <View style={platformStyles.actions}>
        <TouchableOpacity
          style={[
            platformStyles.button,
            (!changed || update.isPending) && platformStyles.disabled,
          ]}
          disabled={!changed || update.isPending}
          onPress={() => {
            sentRef.current = { status, remarks };
            update.mutate({
              id: ticket.public_id,
              status,
              admin_remarks: remarks,
            });
          }}
        >
          <Text style={platformStyles.buttonText}>Save changes</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            platformStyles.outlineButton,
            !changed && platformStyles.disabled,
          ]}
          disabled={!changed || update.isPending}
          onPress={() => {
            setStatus(ticket.status);
            setRemarks(ticket.admin_remarks ?? '');
          }}
        >
          <Text style={platformStyles.outlineButtonText}>Discard</Text>
        </TouchableOpacity>
      </View>
    </Section>
  );
}

/** "Name · Engineer · Designation" or "Name · Agent (school agent)". */
function assigneeLabel(
  person: PlatformTicketAssignee,
  schoolAgent: string | undefined,
) {
  const role = person.role_display.replace('EduCard ', '');
  if (person.role === USER_ROLES.EDUCARD_AGENT) {
    const mark = person.public_id === schoolAgent ? ' (school agent)' : '';
    return `${person.full_name} · ${role}${mark}`;
  }
  return [person.full_name, role, person.designation]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Who works the ticket: an engineer to fix it, or an agent to explain the process.
 * Saved at once; the person assigned gets an email.
 */
function AssigneeSection({
  ticket,
  canAssign,
}: Readonly<{ ticket: PlatformFeedback; canAssign: boolean }>) {
  const { data: people = [], isLoading } = useTicketAssignees(canAssign);
  const update = useUpdateFeedback();
  const assignee = ticket.assigned_to;
  const agent = ticket.organization_agent;
  const assign = (publicId: string) =>
    update.mutate({
      id: ticket.public_id,
      assigned_to: publicId === UNASSIGNED ? '' : publicId,
    });
  // Engineers first (they fix it), then agents (they explain the process).
  const ordered = [
    ...people.filter(person => person.role === USER_ROLES.EDUCARD_ENGINEER),
    ...people.filter(person => person.role === USER_ROLES.EDUCARD_AGENT),
  ];
  const options = [
    { value: UNASSIGNED, label: 'Unassigned' },
    ...ordered.map(person => ({
      value: person.public_id,
      label: assigneeLabel(person, agent?.public_id),
    })),
  ];

  return (
    <Section title="Assigned to">
      {assignee ? (
        <>
          <Text style={platformStyles.title}>
            {assigneeLabel(assignee, agent?.public_id)}
          </Text>
          <Text style={platformStyles.meta}>
            {ticket.assigned_by_name
              ? `Assigned by ${ticket.assigned_by_name}`
              : 'Assigned'}
            {ticket.assigned_at
              ? ` · ${formatRelative(ticket.assigned_at)}`
              : ''}
          </Text>
        </>
      ) : (
        <Text style={platformStyles.note}>
          Nobody is working on this ticket yet.
        </Text>
      )}
      {canAssign ? (
        <>
          <SearchableSelect
            options={options}
            value={assignee?.public_id ?? UNASSIGNED}
            onValueChange={assign}
            title="Assign the ticket"
            placeholder="Choose an engineer or agent"
            disabled={update.isPending}
            loading={isLoading}
          />
          {agent && assignee?.public_id !== agent.public_id ? (
            <TouchableOpacity
              style={platformStyles.outlineButton}
              disabled={update.isPending}
              onPress={() => assign(agent.public_id)}
            >
              <Text style={platformStyles.outlineButtonText}>
                Assign the school&apos;s agent ({agent.full_name})
              </Text>
            </TouchableOpacity>
          ) : null}
          <Text style={platformStyles.meta}>
            The person assigned gets an email with the ticket
            {agent ? `, copied to ${agent.full_name} (school agent)` : ''}.
          </Text>
        </>
      ) : null}
      {!canAssign && agent ? (
        <Text style={platformStyles.meta}>School agent: {agent.full_name}</Text>
      ) : null}
    </Section>
  );
}

/** Status badges, then what was reported: subject, description, files and GitHub issue. */
function TicketSummary({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  return (
    <>
      <View style={platformStyles.badges}>
        <ToneBadge
          tone={TICKET_STATUS_TONES[ticket.status]}
          label={ticket.status_display}
        />
        <ToneBadge
          tone={TICKET_TYPE_TONES[ticket.feedback_type]}
          label={ticket.feedback_type_display}
        />
        {ticket.module_display ? (
          <ToneBadge tone="teal" label={ticket.module_display} />
        ) : null}
      </View>

      <Section title={ticket.subject}>
        <Text style={platformStyles.meta}>
          Raised by {ticket.user_name} · {formatRelative(ticket.created_at)}
        </Text>
        <Text style={platformStyles.body}>{ticket.description}</Text>
        {ticket.attachments.map(file => (
          <TouchableOpacity
            key={file.public_id}
            style={[platformStyles.cardTop, platformStyles.outlineButton]}
            onPress={() => openExternalLink(file.file_url)}
          >
            <Paperclip size={14} color={PLATFORM_SOFT_TEXT} />
            <Text style={platformStyles.outlineButtonText} numberOfLines={1}>
              {file.file_name}
            </Text>
          </TouchableOpacity>
        ))}
        {ticket.github_issue_url ? (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            onPress={() => openExternalLink(ticket.github_issue_url)}
          >
            <Text style={platformStyles.outlineButtonText}>
              {ticket.github_issue_number
                ? `GitHub #${ticket.github_issue_number}`
                : 'GitHub issue'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </Section>
    </>
  );
}

/** Who raised the ticket, with call and email shortcuts. */
function RaisedBySection({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  return (
    <Section title="Raised by">
      <InfoRow label="Name" value={ticket.user_name} />
      <InfoRow label="Role" value={ticket.user_role_display} />
      <InfoRow label="Phone" value={ticket.user_phone} />
      <InfoRow label="Email" value={ticket.user_email} />
      <View style={platformStyles.actions}>
        {ticket.user_phone ? (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            onPress={() => void Linking.openURL(`tel:${ticket.user_phone}`)}
          >
            <Text style={platformStyles.outlineButtonText}>Call</Text>
          </TouchableOpacity>
        ) : null}
        {ticket.user_email ? (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            onPress={() => void Linking.openURL(`mailto:${ticket.user_email}`)}
          >
            <Text style={platformStyles.outlineButtonText}>Email</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </Section>
  );
}

export default function ComplaintDetailScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformComplaint'>>();
  const { isEngineer } = usePlatformRole();
  const {
    data: ticket,
    isLoading,
    isRefetching,
    refetch,
  } = useFeedbackTicket(params.id);

  return (
    <PlatformDetailScreen
      title={ticket?.ticket_number ?? 'Ticket'}
      subtitle={ticket?.organization_name}
      isLoading={isLoading}
      notFound={!ticket}
      notFoundMessage="Ticket not found. It may have been removed, or it belongs to a school you do not look after."
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {ticket ? (
        <>
          <TicketSummary ticket={ticket} />

          <ResponseSection key={ticket.public_id} ticket={ticket} />
          <AssigneeSection ticket={ticket} canAssign={!isEngineer} />

          <Section title="School">
            <InfoRow label="Name" value={ticket.organization_name} />
            <InfoRow
              label="Location"
              value={[ticket.organization_city, ticket.organization_state]
                .filter(Boolean)
                .join(', ')}
            />
            {/* Engineers have no schools of their own, so the profile would not open. */}
            {isEngineer ? null : (
              <TouchableOpacity
                style={platformStyles.outlineButton}
                onPress={() =>
                  navigation.navigate('PlatformSchool', {
                    id: ticket.organization_public_id,
                  })
                }
              >
                <Text style={platformStyles.outlineButtonText}>
                  Open school profile
                </Text>
              </TouchableOpacity>
            )}
          </Section>

          <RaisedBySection ticket={ticket} />

          {ticket.resolved_at ? (
            <Text style={platformStyles.meta}>
              Resolved {formatRelative(ticket.resolved_at)}
              {ticket.resolved_by_name ? ` by ${ticket.resolved_by_name}` : ''}
            </Text>
          ) : null}
        </>
      ) : null}
    </PlatformDetailScreen>
  );
}
