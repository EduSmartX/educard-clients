/**
 * Store Setup > ID cards: the school's cards, EduCard's ready-made designs (live as
 * soon as the school picks one) and the school's own artwork with design notes, followed
 * through EduCard's design until the school approves the sample cards.
 */
import {
  APPROVAL_STATUS,
  APPROVAL_STATUS_LABELS,
  DESIGN_NOTES_MAX_LENGTH,
  DESIGN_REQUEST_STAGE,
  EDITABLE_APPROVAL_STATUSES,
  getErrorMessage,
  type ApprovalStatus,
  type IdCardDesign,
  type IdCardDesignRequest,
  type IdCardDesignRequestDetail,
  type IdCardTemplate,
} from '@educard/shared';
import { ImagePlus, Upload } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/common';
import { getMediaUrl } from '@/constants/config';
import {
  pickStoreImage,
  useAdoptIdCardDesign,
  useDecideIdCardRequest,
  useIdCardDesigns,
  useIdCardRequest,
  useIdCardRequests,
  useIdCardTemplates,
  useSaveIdCardRequest,
  useWithdrawIdCardRequest,
  useWithdrawIdCardTemplate,
  type UploadFile,
} from '@/features/store';
import { CardPreviewImage } from '@/features/store/components/CardPreviewImage';
import { SchoolCardDetails } from '@/features/store/components/SchoolCardDetails';
import {
  ClassScopePicker,
  WHOLE_SCHOOL_SCOPE,
  isScopeComplete,
  scopeClassIds,
  useGradeOptions,
  type ClassScope,
} from '@/features/store/components/ClassScopePicker';
import {
  DesignArtwork,
  DesignHistory,
  DesignProgress,
  DesignSamples,
  DesignStageBadge,
  NoteSheet,
} from '@/features/store/components/DesignRequestParts';
import { storeStyles as s } from '@/features/store/components/store-styles';
import { confirmCoverage } from '@/features/store/utils/coverage-confirm';
import { showToast } from '@/utils/toast';

const STATUS_COLOURS: Record<ApprovalStatus, { bg: string; fg: string }> = {
  [APPROVAL_STATUS.PENDING]: { bg: '#fef3c7', fg: '#92400e' },
  [APPROVAL_STATUS.APPROVED]: { bg: '#dcfce7', fg: '#166534' },
  [APPROVAL_STATUS.REJECTED]: { bg: '#fee2e2', fg: '#991b1b' },
  [APPROVAL_STATUS.SUPERSEDED]: { bg: '#f3f4f6', fg: '#4b5563' },
};

function StatusBadge({ status }: Readonly<{ status: ApprovalStatus }>) {
  const colours = STATUS_COLOURS[status];
  return (
    <Text
      style={[styles.badge, { backgroundColor: colours.bg, color: colours.fg }]}
    >
      {APPROVAL_STATUS_LABELS[status] ?? status}
    </Text>
  );
}

function TemplatePreviews({
  template,
}: Readonly<{ template: IdCardTemplate }>) {
  const orientation = template.design?.orientation ?? 'landscape';
  if (template.can_preview) {
    return (
      <>
        <CardPreviewImage
          path={template.front_preview_url}
          orientation={orientation}
          width={200}
        />
        {template.design?.has_back && (
          <CardPreviewImage
            path={template.back_preview_url}
            orientation={orientation}
            width={200}
          />
        )}
      </>
    );
  }
  if (template.image_url) {
    return (
      <Image
        source={{ uri: getMediaUrl(template.image_url) }}
        style={styles.artwork}
        resizeMode="contain"
      />
    );
  }
  return null;
}

function TemplateCard({ template }: Readonly<{ template: IdCardTemplate }>) {
  const withdraw = useWithdrawIdCardTemplate();
  const editable = (EDITABLE_APPROVAL_STATUSES as readonly string[]).includes(
    template.status,
  );
  return (
    <View style={s.card}>
      <View style={styles.cardHeader}>
        <View style={styles.flex}>
          <Text style={s.cardTitle}>{template.name}</Text>
          <Text style={s.hint}>
            {template.is_default ? 'Whole school' : template.class_name}
            {template.design?.is_library ? ' · EduCard design' : ''}
          </Text>
        </View>
        <StatusBadge status={template.status} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.previews}>
          <TemplatePreviews template={template} />
        </View>
      </ScrollView>
      {!template.can_preview && template.status === APPROVAL_STATUS.PENDING && (
        <Text style={s.hint}>
          EduCard is preparing the print design from your artwork.
        </Text>
      )}
      {template.status === APPROVAL_STATUS.REJECTED && template.review_notes ? (
        <Text style={s.error}>EduCard: {template.review_notes}</Text>
      ) : null}
      {editable && (
        <TouchableOpacity
          style={[s.secondaryButton, styles.withdraw]}
          disabled={withdraw.isPending}
          onPress={() =>
            withdraw.mutate(template.public_id, {
              onSuccess: () => showToast('success', 'Template withdrawn'),
              onError: error => showToast('error', getErrorMessage(error)),
            })
          }
        >
          <Text style={s.secondaryButtonText}>Withdraw</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function AdoptSheet({
  design,
  onClose,
}: Readonly<{
  design: IdCardDesign | null;
  onClose: () => void;
}>) {
  const [scope, setScope] = useState<ClassScope>(WHOLE_SCHOOL_SCOPE);
  const adopt = useAdoptIdCardDesign();
  const close = () => {
    setScope(WHOLE_SCHOOL_SCOPE);
    onClose();
  };
  const adoptDesign = (replace = false) =>
    design &&
    adopt.mutate(
      {
        design_public_id: design.public_id,
        class_public_ids: scopeClassIds(scope),
        replace,
      },
      {
        onSuccess: () => {
          showToast('success', `${design.name} is now your ID card`);
          close();
        },
        onError: error => {
          if (!confirmCoverage(error, () => adoptDesign(true))) {
            showToast('error', getErrorMessage(error));
          }
        },
      },
    );
  return (
    <Modal
      visible={Boolean(design)}
      transparent
      animationType="slide"
      onRequestClose={close}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Use {design?.name}</Text>
          <Text style={[s.hint, styles.gap]}>
            Students&apos; photos, names, class and blood group are filled in
            from their profiles when the cards are printed.
          </Text>
          <Text style={s.label}>For</Text>
          <ClassScopePicker value={scope} onChange={setScope} />
          <View style={styles.sheetActions}>
            <TouchableOpacity style={styles.cancel} onPress={close}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <SubmitButton
              label="Use design"
              isLoading={adopt.isPending}
              disabled={!isScopeComplete(scope)}
              onPress={() => adoptDesign()}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ArtworkPicker({
  side,
  file,
  existingUrl,
  onPick,
}: Readonly<{
  side: string;
  file?: UploadFile;
  existingUrl?: string;
  onPick: (file: UploadFile) => void;
}>) {
  const uri = file ? file.uri : (getMediaUrl(existingUrl) ?? '');
  return (
    <View style={styles.flex}>
      <Text style={s.label}>{side} *</Text>
      {uri ? (
        <Image
          source={{ uri }}
          style={styles.sideArtwork}
          resizeMode="contain"
        />
      ) : null}
      <TouchableOpacity
        style={[s.secondaryButton, styles.gap]}
        onPress={() =>
          void pickStoreImage().then(picked => picked && onPick(picked))
        }
      >
        <ImagePlus size={16} color="#2563eb" />
        <Text style={s.secondaryButtonText}>{uri ? 'Replace' : 'Choose'}</Text>
      </TouchableOpacity>
    </View>
  );
}

/** Send a new design (both sides required) or edit one already sent, with design notes. */
function DesignRequestSheet({
  open,
  editing,
  onClose,
}: Readonly<{
  open: boolean;
  editing?: IdCardDesignRequestDetail;
  onClose: () => void;
}>) {
  const gradeOptions = useGradeOptions();
  const [name, setName] = useState(editing?.name ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [scope, setScope] = useState<ClassScope>(
    editing && editing.class_public_ids.length > 0
      ? { wholeSchool: false, classIds: editing.class_public_ids }
      : WHOLE_SCHOOL_SCOPE,
  );
  // The request lists every section of its grades; the picker holds one per grade.
  const normalised = useRef(false);
  useEffect(() => {
    if (!editing || normalised.current || gradeOptions.length === 0) {
      return;
    }
    normalised.current = true;
    const sent = new Set(editing.class_public_ids);
    const classIds = gradeOptions
      .filter(option => sent.has(option.value))
      .map(option => option.value);
    if (classIds.length > 0) {
      setScope({ wholeSchool: false, classIds });
    }
  }, [editing, gradeOptions]);
  const [front, setFront] = useState<UploadFile>();
  const [back, setBack] = useState<UploadFile>();
  const save = useSaveIdCardRequest();
  const missingArt = !editing && (!front || !back);

  const submit = () =>
    save.mutate(
      {
        publicId: editing?.public_id,
        payload: {
          name: name.trim(),
          notes: notes.trim(),
          class_public_ids: scopeClassIds(scope),
          product_public_id: editing?.product_public_id ?? '',
        },
        front,
        back,
      },
      {
        onSuccess: () => {
          showToast(
            'success',
            editing ? 'Design request updated' : 'Sent to EduCard',
          );
          onClose();
        },
        onError: error => showToast('error', getErrorMessage(error)),
      },
    );

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.sheetTitle}>
              {editing ? `Edit ${editing.name}` : 'Upload your own design'}
            </Text>
            <Text style={[s.hint, styles.gap]}>
              {editing
                ? 'Name, classes or notes keep the design where it is. New artwork goes back to EduCard as a fresh submission.'
                : 'Send the front and back of your card. EduCard designs it and sends you sample cards with your students to approve.'}
            </Text>
            <View style={s.field}>
              <Text style={s.label}>Name *</Text>
              <TextInput
                style={s.input}
                value={name}
                onChangeText={setName}
                maxLength={150}
                placeholder="e.g. 2026 ID card"
              />
            </View>
            <View style={s.field}>
              <Text style={s.label}>For</Text>
              <ClassScopePicker value={scope} onChange={setScope} />
            </View>
            <View style={[s.field, styles.sides]}>
              <ArtworkPicker
                side="Front"
                file={front}
                existingUrl={editing?.front_image_url}
                onPick={setFront}
              />
              <ArtworkPicker
                side="Back"
                file={back}
                existingUrl={editing?.back_image_url}
                onPick={setBack}
              />
            </View>
            <View style={s.field}>
              <Text style={s.label}>Notes for the designer</Text>
              <TextInput
                style={[s.input, styles.multiline]}
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={DESIGN_NOTES_MAX_LENGTH}
                placeholder="Colours to keep, fields that must appear, things to avoid"
              />
            </View>
            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancel} onPress={onClose}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <SubmitButton
                label={editing ? 'Save' : 'Send to EduCard'}
                isLoading={save.isPending}
                disabled={!name.trim() || missingArt || !isScopeComplete(scope)}
                onPress={submit}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A request's full page as a sheet: sample cards to approve, notes, history, edit. */
function DesignRequestDetailSheet({
  publicId,
  onEdit,
  onClose,
}: Readonly<{
  publicId: string | null;
  onEdit: (request: IdCardDesignRequestDetail) => void;
  onClose: () => void;
}>) {
  const { data, isLoading } = useIdCardRequest(publicId ?? undefined);
  const decide = useDecideIdCardRequest();
  const withdraw = useWithdrawIdCardRequest();
  const [asking, setAsking] = useState(false);
  const request = data?.data;
  const reviewing = Boolean(request?.school_actions.length);

  const confirmWithdraw = () =>
    request &&
    Alert.alert(
      'Withdraw this design?',
      'EduCard stops working on it and the artwork is removed.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: () =>
            withdraw.mutate(request.public_id, {
              onSuccess: () => {
                showToast('success', 'Design request withdrawn');
                onClose();
              },
              onError: error => showToast('error', getErrorMessage(error)),
            }),
        },
      ],
    );

  const decideRequest = (approve: boolean, note = '', replace = false) =>
    request &&
    decide.mutate(
      { publicId: request.public_id, approve, note, replace },
      {
        onSuccess: () => {
          showToast(
            'success',
            approve
              ? 'Design approved. You can order with it now.'
              : 'Changes sent to EduCard',
          );
          setAsking(false);
        },
        onError: error => {
          if (
            !confirmCoverage(error, () => decideRequest(approve, note, true))
          ) {
            showToast('error', getErrorMessage(error));
          }
        },
      },
    );

  return (
    <Modal
      visible={Boolean(publicId)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {isLoading || !request ? (
            <ActivityIndicator color="#2563eb" />
          ) : (
            <ScrollView>
              <View style={styles.cardHeader}>
                <View style={styles.flex}>
                  <Text style={styles.sheetTitle}>{request.name}</Text>
                  <Text style={s.hint}>{request.scope_label}</Text>
                </View>
                <DesignStageBadge stage={request.stage} />
              </View>
              <DesignProgress steps={request.steps} stage={request.stage} />
              {request.latest_note ? (
                <Text style={styles.latestNote}>
                  {request.latest_note.by_educard ? 'EduCard: ' : 'You: '}
                  {request.latest_note.note}
                </Text>
              ) : null}
              {request.samples.length > 0 && (
                <>
                  <Text style={styles.section}>Sample cards</Text>
                  <DesignSamples request={request} />
                </>
              )}
              {reviewing && (
                <View style={styles.sheetActions}>
                  <TouchableOpacity
                    style={styles.cancel}
                    onPress={() => setAsking(true)}
                  >
                    <Text style={styles.cancelText}>Request changes</Text>
                  </TouchableOpacity>
                  <SubmitButton
                    label="Approve"
                    isLoading={decide.isPending}
                    onPress={() => decideRequest(true)}
                  />
                </View>
              )}
              <Text style={styles.section}>Artwork you sent</Text>
              <DesignArtwork request={request} />
              <Text style={styles.section}>Notes for the designer</Text>
              <Text style={s.hint}>
                {request.notes || 'No notes were added.'}
              </Text>
              <Text style={styles.section}>History</Text>
              <DesignHistory history={request.history} />
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancel} onPress={onClose}>
                  <Text style={styles.cancelText}>Close</Text>
                </TouchableOpacity>
                {request.is_open && (
                  <>
                    <TouchableOpacity
                      style={styles.cancel}
                      onPress={() => onEdit(request)}
                    >
                      <Text style={styles.cancelText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cancel}
                      onPress={confirmWithdraw}
                    >
                      <Text style={[styles.cancelText, styles.danger]}>
                        Withdraw
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
      <NoteSheet
        open={asking}
        title="What should change?"
        hint="EduCard will update the design and send you new sample cards."
        confirmLabel="Send"
        required
        isPending={decide.isPending}
        onConfirm={note => decideRequest(false, note)}
        onClose={() => setAsking(false)}
      />
    </Modal>
  );
}

function DesignRequestCard({
  request,
  onOpen,
}: Readonly<{ request: IdCardDesignRequest; onOpen: () => void }>) {
  const reviewing = request.stage === DESIGN_REQUEST_STAGE.SCHOOL_REVIEW;
  return (
    <TouchableOpacity style={s.card} onPress={onOpen}>
      <View style={styles.cardHeader}>
        <View style={styles.flex}>
          <Text style={s.cardTitle}>{request.name}</Text>
          <Text style={s.hint}>{request.scope_label}</Text>
        </View>
        <DesignStageBadge stage={request.stage} />
      </View>
      <DesignArtwork request={request} />
      <DesignProgress steps={request.steps} stage={request.stage} />
      <Text style={[s.secondaryButtonText, styles.gap]}>
        {reviewing ? 'Review sample cards ›' : 'View details ›'}
      </Text>
    </TouchableOpacity>
  );
}

export function IdCardSetup() {
  const { data: templatesResponse, isLoading } = useIdCardTemplates();
  const { data: designsResponse, isLoading: designsLoading } =
    useIdCardDesigns();
  const { data: requestsResponse } = useIdCardRequests({ stage: 'open' });
  const [adopting, setAdopting] = useState<IdCardDesign | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<IdCardDesignRequestDetail>();
  const [viewing, setViewing] = useState<string | null>(null);
  const requests = requestsResponse?.data ?? [];

  const templates = (templatesResponse?.data ?? []).filter(
    template => template.status !== APPROVAL_STATUS.SUPERSEDED,
  );
  const designs = designsResponse?.data ?? [];

  let yourCards: ReactNode;
  if (isLoading) {
    yourCards = <ActivityIndicator color="#2563eb" />;
  } else if (templates.length === 0 && requests.length > 0) {
    yourCards = null;
  } else if (templates.length === 0) {
    yourCards = (
      <Text style={[s.hint, styles.gap]}>
        No ID card yet. Pick an EduCard design below or upload your own.
      </Text>
    );
  } else {
    yourCards = templates.map(template => (
      <TemplateCard key={template.public_id} template={template} />
    ));
  }

  return (
    <View>
      <Text style={styles.section}>Your ID cards</Text>
      {requests.length > 0 && (
        <>
          <Text style={[s.label, styles.gap]}>Your designs in progress</Text>
          {requests.map(request => (
            <DesignRequestCard
              key={request.public_id}
              request={request}
              onOpen={() => setViewing(request.public_id)}
            />
          ))}
        </>
      )}
      {yourCards}

      <SchoolCardDetails />

      <View style={styles.sectionRow}>
        <Text style={styles.section}>EduCard designs</Text>
        <TouchableOpacity
          style={s.secondaryButton}
          onPress={() => setUploading(true)}
        >
          <Upload size={14} color="#2563eb" />
          <Text style={s.secondaryButtonText}>Upload own</Text>
        </TouchableOpacity>
      </View>
      {designsLoading ? (
        <ActivityIndicator color="#2563eb" />
      ) : (
        designs.map(design => (
          <View key={design.public_id} style={s.card}>
            <Text style={s.cardTitle}>{design.name}</Text>
            {design.description ? (
              <Text style={[s.hint, styles.gap]}>{design.description}</Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.previews}>
                <CardPreviewImage
                  path={design.front_preview_url}
                  orientation={design.orientation}
                  width={200}
                />
                {design.has_back && (
                  <CardPreviewImage
                    path={design.back_preview_url}
                    orientation={design.orientation}
                    width={200}
                  />
                )}
              </View>
            </ScrollView>
            <TouchableOpacity
              style={[s.secondaryButton, styles.gap]}
              onPress={() => setAdopting(design)}
            >
              <Text style={s.secondaryButtonText}>Use this design</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      <AdoptSheet design={adopting} onClose={() => setAdopting(null)} />
      <DesignRequestDetailSheet
        publicId={viewing}
        onEdit={request => {
          setViewing(null);
          setEditing(request);
        }}
        onClose={() => setViewing(null)}
      />
      {(uploading || editing) && (
        <DesignRequestSheet
          key={editing?.public_id ?? 'new'}
          open
          editing={editing}
          onClose={() => {
            setUploading(false);
            setEditing(undefined);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginTop: 8, marginBottom: 8 },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  previews: { flexDirection: 'row', gap: 10, paddingBottom: 6 },
  artwork: {
    width: 200,
    height: 126,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  withdraw: { marginTop: 8 },
  sides: { flexDirection: 'row', gap: 12 },
  sideArtwork: {
    width: '100%',
    height: 90,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  latestNote: {
    fontSize: 13,
    color: '#4c1d95',
    backgroundColor: '#f5f3ff',
    borderRadius: 8,
    padding: 10,
    marginVertical: 8,
  },
  danger: { color: '#be123c' },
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
});
