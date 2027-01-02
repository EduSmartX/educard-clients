/**
 * Pieces of a design request (a school's own ID card artwork) shared by the school's
 * Store Setup and the EduCard console: progress bar, stage badge, artwork, sample
 * cards, history and the note sheet used to reject or ask for changes.
 */
import {
  DESIGN_REQUEST_CONSOLE_LABELS,
  DESIGN_REQUEST_NOTE_MAX_LENGTH,
  DESIGN_REQUEST_STAGE,
  DESIGN_REQUEST_STAGE_LABELS,
  DESIGN_REQUEST_STAGE_TONE,
  formatDateTime,
  type DesignRequestEvent,
  type DesignRequestStep,
  type IdCardDesignRequest,
  type IdCardDesignRequestDetail,
} from '@educard/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/common';
import { getMediaUrl } from '@/constants/config';

import { CardPreviewImage } from './CardPreviewImage';
import { storeStyles as s } from './store-styles';

type Audience = 'school' | 'console';

const TONE_COLOURS: Record<string, { bg: string; fg: string }> = {
  neutral: { bg: '#f1f5f9', fg: '#334155' },
  info: { bg: '#e0f2fe', fg: '#075985' },
  warning: { bg: '#fef3c7', fg: '#92400e' },
  success: { bg: '#dcfce7', fg: '#166534' },
  danger: { bg: '#ffe4e6', fg: '#9f1239' },
};

function labels(audience: Audience) {
  return audience === 'school'
    ? DESIGN_REQUEST_STAGE_LABELS
    : DESIGN_REQUEST_CONSOLE_LABELS;
}

export function DesignStageBadge({
  stage,
  audience = 'school',
}: Readonly<{ stage: string; audience?: Audience }>) {
  const colours =
    TONE_COLOURS[DESIGN_REQUEST_STAGE_TONE[stage] ?? 'neutral'] ??
    TONE_COLOURS.neutral;
  return (
    <Text
      style={[styles.badge, { backgroundColor: colours.bg, color: colours.fg }]}
    >
      {labels(audience)[stage] ?? stage}
    </Text>
  );
}

export function DesignProgress({
  steps,
  stage,
  audience = 'school',
}: Readonly<{
  steps: DesignRequestStep[];
  stage: string;
  audience?: Audience;
}>) {
  const names = labels(audience);
  let currentColour = '#8b5cf6';
  if (stage === DESIGN_REQUEST_STAGE.REJECTED) currentColour = '#f43f5e';
  if (stage === DESIGN_REQUEST_STAGE.CHANGES_REQUESTED)
    currentColour = '#f59e0b';
  const index = steps.findIndex(step => step.current);
  const position = index === -1 ? steps.length : index + 1;
  let currentLabel = index === -1 ? names.ready : names[steps[index].code];
  if (stage === DESIGN_REQUEST_STAGE.CHANGES_REQUESTED) {
    currentLabel = names.changes_requested;
  }
  if (stage === DESIGN_REQUEST_STAGE.REJECTED) currentLabel = names.rejected;

  return (
    <View style={styles.progress}>
      <View style={styles.progressBars}>
        {steps.map(step => {
          let colour = '#e5e7eb';
          if (step.done) colour = '#10b981';
          if (step.current) colour = currentColour;
          return (
            <View
              key={step.code}
              style={[styles.progressBar, { backgroundColor: colour }]}
            />
          );
        })}
      </View>
      <Text style={s.hint}>
        Step {position} of {steps.length}: {currentLabel}
      </Text>
    </View>
  );
}

export function DesignArtwork({
  request,
}: Readonly<{ request: IdCardDesignRequest }>) {
  return (
    <View style={styles.artworkRow}>
      {[request.front_image_url, request.back_image_url]
        .filter(Boolean)
        .map(url => (
          <Image
            key={url}
            source={{ uri: getMediaUrl(url) }}
            style={styles.artwork}
            resizeMode="contain"
          />
        ))}
    </View>
  );
}

/**
 * Sample cards rendered with real students, one student at a time at full width:
 * Front / Back on top, Previous / Next to move between students.
 */
export function DesignSamples({
  request,
}: Readonly<{ request: IdCardDesignRequestDetail }>) {
  const [index, setIndex] = useState(0);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [width, setWidth] = useState(0);
  const { samples } = request;
  if (samples.length === 0) {
    return null;
  }
  const orientation = request.design?.orientation ?? 'landscape';
  const current = Math.min(index, samples.length - 1);
  const sample = samples[current];
  const hasBack = Boolean(sample.back_preview_url);
  const shown = side === 'back' && hasBack ? 'back' : 'front';
  const cardWidth = orientation === 'portrait' ? 280 : width;

  return (
    <View style={styles.sample}>
      <View style={styles.segment}>
        {(['front', 'back'] as const).map(value => (
          <TouchableOpacity
            key={value}
            style={[styles.segmentItem, shown === value && styles.segmentOn]}
            disabled={value === 'back' && !hasBack}
            onPress={() => setSide(value)}
            accessibilityRole="tab"
            accessibilityState={{
              selected: shown === value,
              disabled: value === 'back' && !hasBack,
            }}
          >
            <Text
              style={[
                styles.segmentText,
                shown === value && styles.segmentTextOn,
                value === 'back' && !hasBack && styles.muted,
              ]}
            >
              {value === 'front' ? 'Front' : 'Back'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View
        style={styles.stage}
        onLayout={event =>
          setWidth(Math.floor(event.nativeEvent.layout.width) - 24)
        }
      >
        {cardWidth > 0 ? (
          <CardPreviewImage
            key={`${sample.public_id}-${shown}`}
            path={
              shown === 'back'
                ? sample.back_preview_url
                : sample.front_preview_url
            }
            orientation={orientation}
            width={cardWidth}
          />
        ) : null}
      </View>

      <Text style={styles.sampleName}>
        {sample.name}
        {sample.class_name ? (
          <Text style={s.hint}> · {sample.class_name}</Text>
        ) : null}
      </Text>

      {samples.length > 1 ? (
        <View style={styles.pager}>
          <TouchableOpacity
            style={[styles.pagerButton, current === 0 && styles.disabled]}
            disabled={current === 0}
            onPress={() => setIndex(current - 1)}
          >
            <ChevronLeft size={16} color="#374151" />
            <Text style={styles.pagerText}>Previous</Text>
          </TouchableOpacity>
          <Text style={s.hint}>
            {current + 1} of {samples.length}
          </Text>
          <TouchableOpacity
            style={[
              styles.pagerButton,
              current === samples.length - 1 && styles.disabled,
            ]}
            disabled={current === samples.length - 1}
            onPress={() => setIndex(current + 1)}
          >
            <Text style={styles.pagerText}>Next</Text>
            <ChevronRight size={16} color="#374151" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

function eventWho(event: DesignRequestEvent): string {
  const side = event.by_educard ? 'EduCard' : 'School';
  return event.by ? `${event.by} (${side})` : side;
}

export function DesignHistory({
  history,
}: Readonly<{ history: DesignRequestEvent[] }>) {
  return (
    <View>
      {history.map((event, index) => (
        <View key={`${event.at}-${index}`} style={styles.event}>
          <View
            style={[
              styles.dot,
              event.by_educard ? styles.educardDot : styles.schoolDot,
            ]}
          />
          <View style={styles.flex}>
            <Text style={styles.eventTitle}>{event.action_label}</Text>
            <Text style={s.hint}>
              {eventWho(event)} · {formatDateTime(event.at)}
            </Text>
            {event.note ? <Text style={styles.note}>{event.note}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

interface NoteSheetProps {
  open: boolean;
  title: string;
  hint: string;
  confirmLabel: string;
  required?: boolean;
  isPending?: boolean;
  onConfirm: (note: string) => void;
  onClose: () => void;
}

/** A bottom sheet asking for a note (required to reject or ask for changes). */
export function NoteSheet({
  open,
  title,
  hint,
  confirmLabel,
  required = false,
  isPending = false,
  onConfirm,
  onClose,
}: Readonly<NoteSheetProps>) {
  // The note is kept until the sheet closes, so a failed send can be retried as written.
  const [note, setNote] = useState('');
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setNote('');
    }
  }
  const close = () => {
    setNote('');
    onClose();
  };
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={close}
    >
      {/* Lifts the sheet above the keyboard, so Cancel and Send stay reachable. */}
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Close"
        />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Text style={[s.hint, styles.gap]}>{hint}</Text>
          <TextInput
            style={[s.input, styles.multiline]}
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={DESIGN_REQUEST_NOTE_MAX_LENGTH}
            placeholder={required ? 'Write a note *' : 'Note (optional)'}
          />
          <View style={styles.sheetActions}>
            <TouchableOpacity style={styles.cancel} onPress={close}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <SubmitButton
              fullWidth={false}
              style={styles.flex}
              label={confirmLabel}
              isLoading={isPending}
              disabled={required && !note.trim()}
              onPress={() => onConfirm(note.trim())}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const designSheetStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
    maxHeight: '92%',
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  gap: { marginTop: 8, marginBottom: 8 },
});

const styles = StyleSheet.create({
  ...designSheetStyles,
  flex: { flex: 1 },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progress: { gap: 6, marginVertical: 8 },
  progressBars: { flexDirection: 'row', gap: 4 },
  progressBar: { flex: 1, height: 6, borderRadius: 3 },
  artworkRow: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  artwork: {
    flex: 1,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  sample: { marginBottom: 12, gap: 10 },
  segment: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
  },
  segmentItem: { paddingHorizontal: 18, paddingVertical: 7, borderRadius: 8 },
  segmentOn: { backgroundColor: '#ffffff' },
  segmentText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  segmentTextOn: { color: '#0f172a' },
  muted: { opacity: 0.4 },
  stage: {
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
  },
  sampleName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pagerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pagerText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  disabled: { opacity: 0.4 },
  event: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  educardDot: { backgroundColor: '#8b5cf6' },
  schoolDot: { backgroundColor: '#0ea5e9' },
  eventTitle: { fontSize: 13, fontWeight: '600', color: '#111827' },
  note: {
    marginTop: 4,
    fontSize: 13,
    color: '#374151',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 8,
  },
});
