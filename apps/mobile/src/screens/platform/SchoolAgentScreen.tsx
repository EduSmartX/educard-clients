/**
 * EduCard admins set a school's territory and the agent who looks after it. Agents that
 * cover the territory are listed first; picking one from elsewhere shows a warning.
 * Save and Remove agent sit in a footer that stays put while the form scrolls.
 */

import {
  agentFit,
  agentSummary,
  sortAgentsForTerritory,
  territoryOptions,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { ScreenHeader, SearchableSelect } from '@/components/ui';
import {
  InfoRow,
  Section,
  useActiveAgents,
  useAssignAgent,
  useOrganization,
  useTerritories,
} from '@/features/platform';
import {
  PLATFORM_GRADIENT,
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

const NONE = '';

/** Whether the chosen agent covers the territory (a warning when they do not). */
function AgentFitNote({
  label,
  outside,
  agentName,
  territoryName,
}: Readonly<{
  label: string;
  outside: boolean;
  agentName?: string;
  territoryName?: string;
}>) {
  return (
    <View style={[styles.fit, outside ? styles.warn : styles.ok]}>
      {outside ? (
        <AlertTriangle size={18} color="#b45309" />
      ) : (
        <CheckCircle2 size={18} color="#047857" />
      )}
      <View style={platformStyles.cardBody}>
        <Text
          style={[styles.fitTitle, outside ? styles.warnText : styles.okText]}
        >
          {label}
        </Text>
        {outside && agentName ? (
          <Text style={styles.fitBody}>
            {agentName} is not assigned to {territoryName ?? 'this territory'}.
            They can still look after this school.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Save the choice, or remove the current agent. */
function AgentFooter({
  bottomInset,
  canSave,
  saving,
  busy,
  canRemove,
  onSave,
  onRemove,
}: Readonly<{
  bottomInset: number;
  canSave: boolean;
  saving: boolean;
  busy: boolean;
  canRemove: boolean;
  onSave: () => void;
  onRemove: () => void;
}>) {
  const disabled = !canSave || busy;
  return (
    <View style={[styles.footer, { paddingBottom: bottomInset + 12 }]}>
      <TouchableOpacity
        style={[styles.primary, disabled && platformStyles.disabled]}
        disabled={disabled}
        onPress={onSave}
      >
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryText}>Save changes</Text>
        )}
      </TouchableOpacity>
      {canRemove ? (
        <TouchableOpacity
          style={styles.danger}
          disabled={busy}
          onPress={onRemove}
        >
          <Trash2 size={16} color="#e11d48" />
          <Text style={styles.dangerText}>Remove agent</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/** The form starts from the saved values once the school has loaded. */
export default function SchoolAgentScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformSchoolAgent'>>();
  const insets = useSafeAreaInsets();
  const { data: school, isLoading, refetch } = useOrganization(params.id);
  const { data: territories = [], isLoading: loadingTerritories } =
    useTerritories();
  const { data: agents, isLoading: loadingAgents } = useActiveAgents();
  const assign = useAssignAgent();

  const current = school?.assigned_agent?.public_id ?? NONE;
  const currentTerritory = school?.territory?.public_id ?? NONE;
  const [agent, setAgent] = useState(current);
  const [territory, setTerritory] = useState(currentTerritory);
  const [confirmRemove, setConfirmRemove] = useState(false);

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
  const chosen = agents?.data.find(person => person.public_id === agent);
  const fit = agentFit(chosen, territory);
  const territoryName = territories.find(
    item => item.public_id === territory,
  )?.name;
  const changed = agent !== current || territory !== currentTerritory;

  const submit = (payload: {
    id: string;
    agent: string | null;
    territory?: string | null;
  }) =>
    assign.mutate(payload, {
      onSuccess: () => {
        setConfirmRemove(false);
        navigation.goBack();
      },
    });
  // "Save changes" sends the agent and the territory.
  const save = () =>
    submit({
      id: params.id,
      agent: agent || null,
      territory: territory || null,
    });
  // "Remove agent" leaves the territory out, so an unsaved territory pick stays unsaved.
  const removeAgent = () => submit({ id: params.id, agent: null });

  const agentName = school?.assigned_agent?.full_name ?? 'The agent';
  const removeMessage = `${agentName} will no longer look after ${school?.name}.`;

  let body;
  if (isLoading) {
    body = <LoadingState color={PLATFORM_PRIMARY} />;
  } else if (!school) {
    body = (
      <ErrorState message="School not found." onRetry={() => void refetch()} />
    );
  } else {
    body = (
      <>
        <ScrollView
          contentContainerStyle={platformStyles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={platformStyles.body}>
            Choose the territory and the EduCard agent who looks after this
            school: its complaints, shipments and enrollments.
          </Text>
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

          {fit ? (
            <AgentFitNote
              label={fit.label}
              outside={fit.tone === 'amber'}
              agentName={chosen?.full_name}
              territoryName={territoryName}
            />
          ) : null}

          <Section title="Current assignment">
            <InfoRow
              label="Territory"
              value={school.territory?.name ?? 'Not set'}
            />
            <InfoRow
              label="Agent"
              value={school.assigned_agent?.full_name ?? 'Not assigned'}
            />
            <InfoRow
              label="Agent ID"
              value={school.assigned_agent?.employee_code}
            />
          </Section>
        </ScrollView>

        <AgentFooter
          bottomInset={insets.bottom}
          canSave={changed}
          saving={assign.isPending && !confirmRemove}
          busy={assign.isPending}
          canRemove={!!current}
          onSave={save}
          onRemove={() => setConfirmRemove(true)}
        />

        <ConfirmDialog
          visible={confirmRemove}
          title="Remove the agent?"
          message={removeMessage}
          confirmText="Remove agent"
          confirmVariant="danger"
          isLoading={assign.isPending}
          onCancel={() => setConfirmRemove(false)}
          onConfirm={removeAgent}
        />
      </>
    );
  }

  return (
    <View style={layoutStyles.container}>
      <ScreenHeader
        title="Edit agent & territory"
        subtitle={school?.name}
        colors={PLATFORM_GRADIENT}
        showBack
      />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  fit: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  warn: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  ok: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  fitTitle: { fontSize: 14, fontWeight: '700' },
  warnText: { color: '#92400e' },
  okText: { color: '#065f46' },
  fitBody: { fontSize: 12, color: '#92400e', marginTop: 2 },
  footer: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb',
  },
  primary: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: PLATFORM_PRIMARY,
  },
  primaryText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  danger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
  },
  dangerText: { fontSize: 15, fontWeight: '700', color: '#e11d48' },
});
