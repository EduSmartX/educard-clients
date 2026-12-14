/**
 * The three steps of one class's ID cards on an order, as on the web console:
 * check each student's card (flag details for the school to correct), send the proof
 * for the school's approval, then print. Admins and agents act; printing is admins'.
 */

import {
  API_ENDPOINTS,
  cardFieldText,
  formatDateTime,
  getErrorMessage,
  type CardOrientation,
  type PlatformLineDetail,
  type PlatformLineStudentDetail,
} from '@educard/shared';
import {
  BellRing,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Lock,
  Send,
  Square,
  XCircle,
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { API_CONFIG } from '@/constants/config';
import { CardPreviewImage } from '@/features/store/components/CardPreviewImage';
import { openAttachmentExternally } from '@/utils/attachment-utils';
import { showToast } from '@/utils/toast';

import { useLineAction } from '../hooks/use-platform-mutations';
import { useLineStudent } from '../hooks/use-platform-queries';

import { Section } from './PlatformScreen';
import { PillBadge, ToneBadge } from './ToneBadge';
import {
  PLATFORM_PRIMARY,
  PLATFORM_SOFT_TEXT,
  platformStyles,
} from './platform-styles';

interface StepProps {
  orderId: string;
  line: PlatformLineDetail;
  /** May change things on this step (still subject to the line being open). */
  canAct: boolean;
}

const STORE = API_ENDPOINTS.PLATFORM.STORE;

function ActionButton({
  label,
  icon: Icon,
  onPress,
  disabled,
  outline = false,
}: Readonly<{
  label: string;
  icon?: typeof Send;
  onPress: () => void;
  disabled?: boolean;
  outline?: boolean;
}>) {
  return (
    <TouchableOpacity
      style={[
        outline ? platformStyles.outlineButton : platformStyles.button,
        styles.actionButton,
        disabled && platformStyles.disabled,
      ]}
      disabled={disabled}
      onPress={onPress}
    >
      {Icon ? (
        <Icon size={15} color={outline ? PLATFORM_SOFT_TEXT : '#fff'} />
      ) : null}
      <Text
        style={
          outline ? platformStyles.outlineButtonText : platformStyles.buttonText
        }
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

type CardField = PlatformLineStudentDetail['fields'][number];

/** One detail printed on the card; tap it to flag it for the school to correct. */
function CardFieldRow({
  field,
  flagged,
  editable,
  onToggle,
}: Readonly<{
  field: CardField;
  flagged: boolean;
  editable: boolean;
  onToggle: () => void;
}>) {
  const shown = cardFieldText(field.value, field.has_photo);
  const Box = flagged ? CheckSquare : Square;
  return (
    <TouchableOpacity
      style={[
        styles.field,
        field.missing && styles.fieldMissing,
        flagged && styles.fieldFlagged,
      ]}
      disabled={!editable}
      onPress={onToggle}
      accessibilityRole={editable ? 'checkbox' : undefined}
      accessibilityState={editable ? { checked: flagged } : undefined}
    >
      {editable ? (
        <Box size={18} color={flagged ? '#e11d48' : '#94a3b8'} />
      ) : null}
      <View style={platformStyles.cardBody}>
        <Text style={platformStyles.meta}>{field.label}</Text>
        <Text style={[styles.fieldValue, shown.missing && styles.missing]}>
          {shown.text}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/** A note for the school, then save (or save and go to the next student). */
function CorrectionForm({
  note,
  onNoteChange,
  busy,
  hasNext,
  onSave,
}: Readonly<{
  note: string;
  onNoteChange: (note: string) => void;
  busy: boolean;
  hasNext: boolean;
  onSave: (thenNext: boolean) => void;
}>) {
  return (
    <>
      <TextInput
        style={[platformStyles.input, platformStyles.inputMultiline]}
        value={note}
        onChangeText={onNoteChange}
        placeholder="Note for the school (optional)"
        placeholderTextColor="#94a3b8"
        multiline
      />
      <View style={platformStyles.actions}>
        <ActionButton
          label="Save"
          outline
          disabled={busy}
          onPress={() => onSave(false)}
        />
        <ActionButton
          label="Save & next"
          icon={ChevronRight}
          disabled={busy || !hasNext}
          onPress={() => onSave(true)}
        />
      </View>
    </>
  );
}

/**
 * The correction note for the student on screen. Another student starts from their
 * saved note. For the same student, a reloaded note replaces the text only if it was not
 * edited since it was loaded or sent, so typing on while a save runs keeps the newer text.
 */
function useNoteDraft(
  student: { public_id: string; note: string } | undefined,
) {
  const [note, setNote] = useState('');
  // The note last loaded (and for whom), and the one last sent with Save.
  const loadedRef = useRef<{ id: string | null; note: string }>({
    id: null,
    note: '',
  });
  const sentRef = useRef<string | null>(null);

  useEffect(() => {
    const id = student?.public_id ?? null;
    const next = student?.note ?? '';
    const loaded = loadedRef.current;
    const sent = id === loaded.id ? sentRef.current : null;
    const untouched = (text: string) =>
      id !== loaded.id || text === loaded.note || text === sent;
    setNote(text => (untouched(text) ? next : text));
    sentRef.current = sent;
    loadedRef.current = { id, note: next };
  }, [student]);

  const markSent = (text: string) => {
    sentRef.current = text;
  };
  return { note, setNote, markSent };
}

/** Step 1: go through each student's card; flag wrong or missing details. */
export function LineCheckStep({ orderId, line, canAct }: Readonly<StepProps>) {
  const { width } = useWindowDimensions();
  const [onlyAttention, setOnlyAttention] = useState(false);
  const listed = useMemo(
    () =>
      onlyAttention
        ? line.students.filter(row => row.needs_attention)
        : line.students,
    [line.students, onlyAttention],
  );
  const [selected, setSelected] = useState<string | null>(null);
  // Stay on the chosen student while they are listed; otherwise start at the first.
  const position = Math.max(
    listed.findIndex(row => row.public_id === selected),
    0,
  );
  const currentRow = listed[position] ?? null;
  const current = currentRow?.public_id ?? null;
  const {
    data: student,
    isLoading,
    isError,
    refetch,
  } = useLineStudent(orderId, line.item_id, current);
  const action = useLineAction(orderId, line.item_id);
  const [flags, setFlags] = useState<string[]>([]);
  const { note, setNote, markSent } = useNoteDraft(student);
  // The student on screen now, read when a save answers (the user may have moved on).
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);
  useEffect(() => {
    setFlags(
      student?.fields
        .filter(field => field.checked)
        .map(field => field.field) ?? [],
    );
  }, [student]);

  const hasPrevious = position > 0;
  const hasNext = position < listed.length - 1;
  const goTo = (index: number) => {
    const row = listed[index];
    if (row) {
      setSelected(row.public_id);
    }
  };
  const editable = canAct && line.is_open && !line.cancelled;
  const attentionCount = line.students.filter(
    row => row.needs_attention,
  ).length;

  const toggleFlag = (field: string) =>
    setFlags(previous =>
      previous.includes(field)
        ? previous.filter(item => item !== field)
        : [...previous, field],
    );
  const saveCorrection = (thenNext: boolean) => {
    if (!current) {
      return;
    }
    const submitted = current;
    const nextId = thenNext ? listed[position + 1]?.public_id : undefined;
    markSent(note);
    action.mutate(
      { action: 'save_correction', student: submitted, fields: flags, note },
      {
        onSuccess: () => {
          // Move on only if the saved student is still the one on screen.
          if (nextId && currentRef.current === submitted) {
            setSelected(nextId);
          }
        },
      },
    );
  };

  const orientation = (line.orientation || 'landscape') as CardOrientation;
  const cardWidth = Math.min(width - 64, 420);

  let studentBody;
  if (isLoading || (!student && !isError)) {
    studentBody = <ActivityIndicator color={PLATFORM_PRIMARY} />;
  } else if (!student) {
    studentBody = (
      <TouchableOpacity onPress={() => void refetch()}>
        <Text style={styles.error}>
          Could not load this student's card. Tap to retry.
        </Text>
      </TouchableOpacity>
    );
  } else {
    studentBody = (
      <>
        <Section title="Card preview">
          {student.sides.map(side => (
            <View key={side} style={styles.side}>
              <Text style={styles.sideLabel}>{side}</Text>
              <CardPreviewImage
                path={`${STORE.LINE_CARD(
                  orderId,
                  line.item_id,
                  student.public_id,
                  side,
                )}?v=${student.version}`}
                orientation={orientation}
                width={cardWidth}
              />
            </View>
          ))}
        </Section>

        <Section
          title="Details on the card"
          hint={editable ? 'Tap what the school must correct.' : undefined}
        >
          {student.to_fix.length > 0 ? (
            <Text style={styles.warning}>
              Waiting for the school to fix: {student.to_fix.join(', ')}
            </Text>
          ) : null}
          {student.fields.map(field => (
            <CardFieldRow
              key={field.field}
              field={field}
              flagged={flags.includes(field.field)}
              editable={editable}
              onToggle={() => toggleFlag(field.field)}
            />
          ))}
          {editable ? (
            <CorrectionForm
              note={note}
              onNoteChange={setNote}
              busy={action.isPending}
              hasNext={hasNext}
              onSave={saveCorrection}
            />
          ) : null}
        </Section>
      </>
    );
  }

  return (
    <>
      <View style={platformStyles.card}>
        <View style={styles.navigator}>
          <TouchableOpacity
            style={[styles.navButton, !hasPrevious && platformStyles.disabled]}
            disabled={!hasPrevious}
            onPress={() => goTo(position - 1)}
            accessibilityLabel="Previous student"
          >
            <ChevronLeft size={20} color="#334155" />
          </TouchableOpacity>
          <View style={styles.navCenter}>
            {currentRow ? (
              <>
                <Text style={platformStyles.title} numberOfLines={1}>
                  {currentRow.name}
                </Text>
                <Text style={platformStyles.meta}>
                  Student {position + 1} of {listed.length} · Roll{' '}
                  {currentRow.roll_number || '—'}
                </Text>
                <View style={styles.navBadge}>
                  <PillBadge
                    label={currentRow.state_label}
                    pill={currentRow.state_style}
                  />
                </View>
              </>
            ) : (
              <Text style={platformStyles.meta}>Nothing to fix here.</Text>
            )}
          </View>
          <TouchableOpacity
            style={[styles.navButton, !hasNext && platformStyles.disabled]}
            disabled={!hasNext}
            onPress={() => goTo(position + 1)}
            accessibilityLabel="Next student"
          >
            <ChevronRight size={20} color="#334155" />
          </TouchableOpacity>
        </View>
        <View style={styles.switchRow}>
          <Text style={platformStyles.meta}>
            Only cards to fix ({attentionCount})
          </Text>
          <Switch
            value={onlyAttention}
            onValueChange={setOnlyAttention}
            trackColor={{ true: PLATFORM_PRIMARY, false: '#cbd5e1' }}
          />
        </View>
        {editable && line.counts.drafts > 0 ? (
          <ActionButton
            label={`Send ${line.counts.drafts} correction${
              line.counts.drafts === 1 ? '' : 's'
            } to school`}
            icon={Send}
            disabled={action.isPending}
            onPress={() => action.mutate({ action: 'send_corrections' })}
          />
        ) : null}
      </View>

      {currentRow ? studentBody : null}
    </>
  );
}

const DECISION_ICONS: Record<string, { icon: typeof Clock; color: string }> = {
  approved: { icon: CheckCircle2, color: '#059669' },
  changes_requested: { icon: XCircle, color: '#e11d48' },
};

/** Step 2: send the proof to the school and follow each approver's answer. */
export function LineApprovalStep({
  orderId,
  line,
  canAct,
}: Readonly<StepProps>) {
  const [notes, setNotes] = useState('');
  // The message on screen now, read when a send answers (the user may have typed on).
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const [opening, setOpening] = useState(false);
  const action = useLineAction(orderId, line.item_id);
  const { approval, proof } = line;
  const editable = canAct && line.is_open && !line.cancelled;

  const openPdf = () => {
    setOpening(true);
    openAttachmentExternally(
      `${API_CONFIG.BASE_URL}${STORE.LINE_PROOF_PDF(orderId, line.item_id)}`,
      `proof-${line.order.order_number}-${line.item_id}.pdf`,
    )
      .catch((error: unknown) =>
        showToast('error', getErrorMessage(error, 'Could not open the PDF')),
      )
      .finally(() => setOpening(false));
  };

  return (
    <>
      <Section
        title={proof ? `Proof v${proof.version}` : 'No proof sent yet'}
        hint={approval.approval_rule}
      >
        <ActionButton
          label={opening ? 'Opening…' : 'Open PDF'}
          icon={FileText}
          outline
          disabled={opening}
          onPress={openPdf}
        />
        {approval.decisions.length ? (
          approval.decisions.map(row => {
            const { icon: Icon, color } = DECISION_ICONS[row.decision] ?? {
              icon: Clock,
              color: '#94a3b8',
            };
            return (
              <View key={row.role} style={styles.decision}>
                <View style={styles.decisionTop}>
                  <Icon size={16} color={color} />
                  <Text style={styles.decisionRole}>
                    {row.role_label}
                    {row.required_person ? ` (${row.required_person})` : ''}
                  </Text>
                  {row.not_needed ? (
                    <ToneBadge label="Not needed" tone="slate" />
                  ) : null}
                </View>
                {row.decided_by ? (
                  <Text style={platformStyles.meta}>
                    {row.decided_by} · {formatDateTime(row.decided_at)}
                  </Text>
                ) : null}
                {row.comment ? (
                  <Text style={platformStyles.body}>“{row.comment}”</Text>
                ) : null}
                {row.flagged.map(flag => (
                  <Text key={flag.name} style={styles.flagged}>
                    {flag.name}
                    {flag.note ? `: ${flag.note}` : ''}
                  </Text>
                ))}
              </View>
            );
          })
        ) : (
          <Text style={platformStyles.meta}>
            Will be sent to:{' '}
            {approval.approvers.join(', ') || 'the school admins'}
          </Text>
        )}
      </Section>

      {editable ? (
        <Section title={approval.send_label}>
          <TextInput
            style={[platformStyles.input, platformStyles.inputMultiline]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Message for the approvers (optional)"
            placeholderTextColor="#94a3b8"
            multiline
          />
          <View style={platformStyles.actions}>
            {approval.can_remind ? (
              <ActionButton
                label="Remind approvers"
                icon={BellRing}
                outline
                disabled={action.isPending}
                onPress={() => action.mutate({ action: 'send_reminder' })}
              />
            ) : null}
            <ActionButton
              label={approval.send_label}
              icon={Send}
              disabled={action.isPending}
              onPress={() => {
                const sent = notes;
                action.mutate(
                  { action: 'send_proof', notes: sent },
                  {
                    // Clear only the message that was sent, not one typed meanwhile.
                    onSuccess: () => {
                      if (notesRef.current === sent) {
                        setNotes('');
                      }
                    },
                  },
                );
              }}
            />
          </View>
          {approval.last_reminder ? (
            <Text style={platformStyles.meta}>
              Last reminder {formatDateTime(approval.last_reminder.at)} by{' '}
              {approval.last_reminder.by}
            </Text>
          ) : null}
        </Section>
      ) : null}

      <Section title="History">
        {approval.history.length ? (
          approval.history.map(entry => (
            <View key={entry.version} style={styles.history}>
              <View style={platformStyles.cardTop}>
                <Text style={platformStyles.title}>v{entry.version}</Text>
                <ToneBadge label={entry.status_label} tone="violet" />
              </View>
              <Text style={platformStyles.meta}>
                Sent {formatDateTime(entry.sent_at)}
              </Text>
              {entry.notes ? (
                <Text style={platformStyles.body}>{entry.notes}</Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={platformStyles.meta}>No proofs sent.</Text>
        )}
      </Section>
    </>
  );
}

/** Step 3: once approved, start processing; printer files stay on the web console. */
export function LinePrintStep({ orderId, line, canAct }: Readonly<StepProps>) {
  const action = useLineAction(orderId, line.item_id);
  const { print } = line;

  if (!print.approved) {
    return (
      <View style={[platformStyles.card, styles.locked]}>
        <Lock size={28} color="#94a3b8" />
        <Text style={platformStyles.title}>
          Printing unlocks once the school approves the proof
        </Text>
        <Text style={[platformStyles.meta, styles.center]}>
          {line.approval.approval_rule}
        </Text>
      </View>
    );
  }

  return (
    <>
      {canAct && print.can_start_processing ? (
        <Section
          title="Start printing"
          hint="Moves the order to Processing so the school knows printing has started."
        >
          <ActionButton
            label="Start processing"
            disabled={action.isPending}
            onPress={() => action.mutate({ action: 'start_processing' })}
          />
        </Section>
      ) : null}
      <Section
        title="Printer files"
        hint="Download the printer files from the web console, where you choose the printer profile."
      >
        {print.profiles.map(profile => (
          <View key={profile.id} style={platformStyles.row}>
            <Text style={platformStyles.rowLabel}>{profile.name}</Text>
            <Text style={platformStyles.rowValue}>{profile.dpi} DPI</Text>
          </View>
        ))}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  navigator: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: { flex: 1, alignItems: 'center', gap: 4 },
  navBadge: { flexDirection: 'row', justifyContent: 'center' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: { gap: 4, alignItems: 'center' },
  sideLabel: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  warning: {
    fontSize: 12,
    color: '#92400e',
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 6,
    padding: 8,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 8,
  },
  fieldMissing: { borderColor: '#fcd34d', backgroundColor: '#fffbeb' },
  fieldFlagged: { borderColor: '#fda4af', backgroundColor: '#fff1f2' },
  fieldValue: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  missing: { color: '#b45309', fontStyle: 'italic' },
  error: { fontSize: 13, color: '#e11d48', textAlign: 'center' },
  decision: {
    gap: 2,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  decisionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  decisionRole: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  flagged: { fontSize: 12, color: '#be123c' },
  history: {
    gap: 2,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  locked: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  center: { textAlign: 'center' },
});
