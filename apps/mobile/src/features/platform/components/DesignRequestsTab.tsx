/**
 * The console catalog's "School uploads" tab: ID card artwork schools sent, with their
 * progress, and a sheet where EduCard accepts, rejects, starts the design or sends the
 * sample cards to the school (the same moves as the web console's request page).
 */
import {
  DESIGN_REQUEST_CONSOLE_LABELS,
  DESIGN_REQUEST_EDUCARD_ACTION,
  DESIGN_REQUEST_EDUCARD_ACTION_LABELS,
  countOf,
  formatDateTime,
  type DesignRequestEducardAction,
  type IdCardDesignRequest,
} from '@educard/shared';
import { Upload } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SearchBar, SubmitButton } from '@/components/common';
import { ActiveFilters, useFilterSheet } from '@/components/filters';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import {
  DesignArtwork,
  DesignHistory,
  DesignProgress,
  DesignSamples,
  DesignStageBadge,
  NoteSheet,
  designSheetStyles,
} from '@/features/store/components/DesignRequestParts';

import { useMoveDesignRequest } from '../hooks/use-platform-mutations';
import {
  useDesignRequest,
  useDesignRequests,
} from '../hooks/use-platform-queries';
import { type FilterChip } from './PagedList';
import { PLATFORM_PRIMARY, platformStyles } from './platform-styles';

const OPEN = 'open';

const STAGE_CHIPS: FilterChip[] = [
  { value: OPEN, label: 'Open (not ready)' },
  ...Object.entries(DESIGN_REQUEST_CONSOLE_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
];

/** The moves confirmed with a note: required to reject, optional with the samples. */
const NOTE_PROMPTS: Partial<
  Record<
    DesignRequestEducardAction,
    { title: string; hint: string; confirm: string; required: boolean }
  >
> = {
  reject: {
    title: 'Reject this artwork?',
    hint: 'The school is told why and can edit the request with new artwork.',
    confirm: 'Reject',
    required: true,
  },
  send_for_review: {
    title: 'Send sample cards to the school?',
    hint: 'The school gets an email and SMS to approve the sample cards or ask for changes.',
    confirm: 'Send',
    required: false,
  },
};

function RequestCard({
  request,
  onOpen,
}: Readonly<{ request: IdCardDesignRequest; onOpen: () => void }>) {
  return (
    <TouchableOpacity style={platformStyles.card} onPress={onOpen}>
      <View style={platformStyles.cardTop}>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {request.name}
          </Text>
          <Text style={platformStyles.meta} numberOfLines={1}>
            {request.organization.name} · {request.scope_label}
          </Text>
        </View>
        <DesignStageBadge stage={request.stage} audience="console" />
      </View>
      <DesignArtwork request={request} />
      <DesignProgress
        steps={request.steps}
        stage={request.stage}
        audience="console"
      />
      <Text style={platformStyles.meta}>
        Sent {formatDateTime(request.submitted_at)}
        {request.submitted_by_name ? ` by ${request.submitted_by_name}` : ''}
      </Text>
    </TouchableOpacity>
  );
}

function DetailRow({
  label,
  value,
}: Readonly<{ label: string; value: string }>) {
  return (
    <View style={platformStyles.row}>
      <Text style={platformStyles.rowLabel}>{label}</Text>
      <Text style={platformStyles.rowValue}>{value}</Text>
    </View>
  );
}

function RequestSheet({
  publicId,
  onClose,
}: Readonly<{ publicId: string | null; onClose: () => void }>) {
  const detail = useDesignRequest(publicId ?? undefined);
  const { data: request, isLoading } = detail;
  const move = useMoveDesignRequest();
  const [prompting, setPrompting] = useState<DesignRequestEducardAction | null>(
    null,
  );

  const run = (action: DesignRequestEducardAction, note = '') =>
    request &&
    move.mutate(
      { id: request.public_id, action, note },
      { onSuccess: () => setPrompting(null) },
    );
  const prompt = prompting ? NOTE_PROMPTS[prompting] : undefined;
  const actions = (request?.educard_actions ??
    []) as DesignRequestEducardAction[];
  const sendBlocked =
    actions.includes(DESIGN_REQUEST_EDUCARD_ACTION.SEND_FOR_REVIEW) &&
    !request?.design?.is_placed;

  return (
    <Modal
      visible={Boolean(publicId)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Close stays reachable while the request loads or when it fails to load. */}
          {!request ? (
            <>
              {isLoading ? (
                <ActivityIndicator color={PLATFORM_PRIMARY} />
              ) : (
                <ErrorState
                  message="Could not load this upload"
                  onRetry={() => void detail.refetch()}
                />
              )}
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancel} onPress={onClose}>
                  <Text style={styles.cancelText}>Close</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <ScrollView>
              <View style={platformStyles.cardTop}>
                <View style={platformStyles.cardBody}>
                  <Text style={styles.sheetTitle}>{request.name}</Text>
                  <Text style={platformStyles.meta}>
                    {request.organization.name} · {request.scope_label}
                  </Text>
                </View>
                <DesignStageBadge stage={request.stage} audience="console" />
              </View>
              <DesignProgress
                steps={request.steps}
                stage={request.stage}
                audience="console"
              />
              {request.latest_note ? (
                <Text style={styles.latestNote}>
                  {request.latest_note.action_label}: {request.latest_note.note}
                </Text>
              ) : null}
              {actions.length > 0 && (
                <View style={styles.actions}>
                  {actions.map(action => (
                    <SubmitButton
                      key={action}
                      label={
                        DESIGN_REQUEST_EDUCARD_ACTION_LABELS[action] ?? action
                      }
                      variant={
                        action === DESIGN_REQUEST_EDUCARD_ACTION.REJECT
                          ? 'danger'
                          : 'primary'
                      }
                      color={
                        action === DESIGN_REQUEST_EDUCARD_ACTION.REJECT
                          ? undefined
                          : PLATFORM_PRIMARY
                      }
                      isLoading={move.isPending && !prompting}
                      disabled={
                        move.isPending ||
                        (action ===
                          DESIGN_REQUEST_EDUCARD_ACTION.SEND_FOR_REVIEW &&
                          sendBlocked)
                      }
                      onPress={() =>
                        NOTE_PROMPTS[action]
                          ? setPrompting(action)
                          : run(action)
                      }
                    />
                  ))}
                  {sendBlocked ? (
                    <Text style={platformStyles.meta}>
                      Place the student details in the design editor on the web
                      console before sending sample cards.
                    </Text>
                  ) : null}
                </View>
              )}
              {request.samples.length > 0 && (
                <>
                  <Text style={styles.section}>Sample cards</Text>
                  <DesignSamples request={request} />
                </>
              )}
              <Text style={styles.section}>Artwork from the school</Text>
              <DesignArtwork request={request} />
              <Text style={styles.section}>Notes for the designer</Text>
              <Text style={platformStyles.body}>
                {request.notes || 'No notes were added.'}
              </Text>
              <Text style={styles.section}>Details</Text>
              <DetailRow label="School" value={request.organization.name} />
              <DetailRow label="Product" value={request.product_name || '—'} />
              <DetailRow label="Classes" value={request.scope_label} />
              <DetailRow
                label="Sent by"
                value={request.submitted_by_name || '—'}
              />
              <DetailRow
                label="Sent on"
                value={formatDateTime(request.submitted_at)}
              />
              <DetailRow
                label="Design"
                value={request.design?.name ?? 'Not started'}
              />
              <Text style={styles.section}>History</Text>
              <DesignHistory history={request.history} />
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancel} onPress={onClose}>
                  <Text style={styles.cancelText}>Close</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
      <NoteSheet
        open={Boolean(prompt)}
        title={prompt?.title ?? ''}
        hint={prompt?.hint ?? ''}
        confirmLabel={prompt?.confirm ?? 'Send'}
        required={prompt?.required}
        isPending={move.isPending}
        onConfirm={note => prompting && run(prompting, note)}
        onClose={() => setPrompting(null)}
      />
    </Modal>
  );
}

export function DesignRequestsTab() {
  const [stage, setStage] = useState(OPEN);
  const filters = useFilterSheet(
    [
      {
        name: 'stage',
        label: 'Stage',
        icon: '🧭',
        value: stage,
        onChange: setStage,
        options: STAGE_CHIPS,
      },
    ],
    'Filter design requests',
  );
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const query = useDesignRequests({
    stage: stage || undefined,
    search: search || undefined,
  });
  const rows = query.data ?? [];

  let body;
  if (query.isLoading) {
    body = <LoadingState color={PLATFORM_PRIMARY} />;
  } else if (query.isError && !query.data) {
    body = (
      <ErrorState
        message="Could not load school uploads"
        onRetry={() => void query.refetch()}
      />
    );
  } else if (!rows.length) {
    body = (
      <EmptyState
        icon={<Upload size={40} color="#cbd5e1" />}
        message="No school uploads"
        subMessage="Artwork schools send for their own ID cards shows here."
      />
    );
  } else {
    body = (
      <>
        <Text style={platformStyles.meta}>
          {countOf(rows.length, 'upload')}
        </Text>
        {rows.map(request => (
          <RequestCard
            key={request.public_id}
            request={request}
            onOpen={() => setOpenId(request.public_id)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      <SearchBar
        value={search}
        onSearch={setSearch}
        placeholder="School or design name"
        showFilter
        onFilterPress={filters.open}
        activeFilterCount={filters.count}
      />
      {filters.count > 0 ? (
        <ActiveFilters
          filters={filters.active.map(item => ({ ...item, value: item.key }))}
          onRemove={filters.clear}
          onClearAll={filters.clearAll}
        />
      ) : null}
      {filters.sheet}
      {body}
      <RequestSheet publicId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  ...designSheetStyles,
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 16,
    marginBottom: 8,
  },
  actions: { gap: 8, marginTop: 8 },
  latestNote: {
    marginTop: 4,
    fontSize: 13,
    color: '#334155',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
  },
});
