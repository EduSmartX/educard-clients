/**
 * Complaints & feedback from schools (agents: their schools; engineers: the tickets
 * assigned to them), filtered by status. Opens a ticket to respond.
 */

import {
  TICKET_STATUS_FLOW,
  TICKET_STATUS_TONES,
  TICKET_TYPE_TONES,
  formatRelative,
  humanize,
  type PlatformFeedback,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { MessageSquareWarning } from 'lucide-react-native';
import { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  PlatformListScreen,
  ToneBadge,
  useFeedbackPages,
  useFeedbackSummary,
  useListControls,
  usePlatformRole,
  useSchoolScope,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  PlatformTabNavigation,
  PlatformTabParamList,
  SharedStackParamList,
} from '@/navigation/types';

function TicketRow({
  ticket,
  onPress,
}: Readonly<{ ticket: PlatformFeedback; onPress: () => void }>) {
  return (
    <TouchableOpacity style={platformStyles.card} onPress={onPress}>
      <View style={platformStyles.badges}>
        <ToneBadge tone="slate" label={ticket.ticket_number} />
        <ToneBadge
          tone={TICKET_STATUS_TONES[ticket.status]}
          label={ticket.status_display}
        />
        <ToneBadge
          tone={TICKET_TYPE_TONES[ticket.feedback_type]}
          label={ticket.feedback_type_display}
        />
      </View>
      <Text style={platformStyles.title} numberOfLines={2}>
        {ticket.subject}
      </Text>
      <Text style={platformStyles.meta} numberOfLines={1}>
        {ticket.organization_name} · {ticket.user_name} ·{' '}
        {formatRelative(ticket.created_at)}
      </Text>
      <Text style={platformStyles.meta} numberOfLines={1}>
        {ticket.assigned_to
          ? `Assigned to ${ticket.assigned_to.full_name}`
          : 'Nobody assigned yet'}
      </Text>
    </TouchableOpacity>
  );
}

export default function ComplaintsScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  const route =
    useRoute<RouteProp<PlatformTabParamList, 'PlatformComplaints'>>();
  // Opened from a school (the PlatformSchoolComplaints route): its id and name.
  const routeParams = route.params as
    | PlatformTabParamList['PlatformComplaints']
    | SharedStackParamList['PlatformSchoolComplaints'];
  const school = routeParams && 'id' in routeParams ? routeParams : undefined;
  const filter =
    routeParams && 'filter' in routeParams ? routeParams.filter : undefined;
  const { isEngineer } = usePlatformRole();
  const controls = useListControls(filter);
  const { debouncedSearch, chip } = controls;
  const scope = useSchoolScope(school);
  const { organization } = scope;
  const params = useMemo(
    () => ({ search: debouncedSearch, status: chip, organization }),
    [debouncedSearch, chip, organization],
  );
  const query = useFeedbackPages(params);
  // Chip counts ignore the status filter itself, so every chip keeps its number.
  const summaryParams = useMemo(
    () => ({ search: debouncedSearch, organization }),
    [debouncedSearch, organization],
  );
  const { data: summary, refetch: refetchSummary } =
    useFeedbackSummary(summaryParams);
  const chips = [
    { value: '', label: 'All', count: summary?.total },
    ...TICKET_STATUS_FLOW.map(status => ({
      value: status,
      label: humanize(status),
      count: summary?.by_status[status] ?? (summary ? 0 : undefined),
    })),
  ];

  return (
    <PlatformListScreen
      title={isEngineer ? 'My complaints' : 'Complaints'}
      subtitle={
        isEngineer
          ? 'The tickets assigned to you'
          : 'Complaints and feedback from schools'
      }
      search={controls.search}
      onSearch={controls.setSearch}
      // Engineers' home tab; admins and agents open it from Manage or a school.
      showBack={!isEngineer || !!school}
      scope={scope.chip}
      searchPlaceholder="Ticket, subject or school"
      chips={chips}
      chip={chip}
      onChip={controls.setChip}
      query={query}
      // Pull-to-refresh updates the status counts with the list.
      onRefresh={() => void refetchSummary()}
      keyOf={ticket => ticket.public_id}
      renderItem={ticket => (
        <TicketRow
          ticket={ticket}
          onPress={() =>
            navigation.navigate('PlatformComplaint', { id: ticket.public_id })
          }
        />
      )}
      noun="ticket"
      emptyIcon={<MessageSquareWarning size={40} color="#94a3b8" />}
      emptyMessage="No tickets found"
      errorMessage="Could not load the tickets"
    />
  );
}
