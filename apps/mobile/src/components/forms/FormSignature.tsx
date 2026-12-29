/**
 * A signature for any form: drawn with a finger, typed in a handwriting style, or a
 * picture from the gallery. Signing happens in a full-screen sheet, so drawing never
 * scrolls the form. A drawn or typed signature is reported as a draft (the server makes
 * the picture it stores); a picture as the file. The form decides when to save.
 */
import {
  createSignatureApi,
  getErrorMessage,
  SIGNATURE_LIMITS,
  SIGNATURE_MIN_STEP,
  SIGNATURE_MODE_LABELS,
  SIGNATURE_STYLES,
  signatureHasRoom,
  signatureIsReady,
  signatureStrokePath,
  type SignatureDraft,
  type SignatureInputMode,
  type SignatureStroke,
  type SignatureStyle,
} from '@educard/shared';
import { Eraser, ImagePlus, PenLine, X } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { apiClient } from '@/api/client';

const signatureApi = createSignatureApi(apiClient);
const INK = '#111827';
const PAD_HEIGHT = 220;
const PREVIEW_DELAY = 400;

export interface SignatureFile {
  uri: string;
  name: string;
  type: string;
}

/** What the form saves: a draft, a file, or that the saved signature was removed. */
export interface SignatureChange {
  draft: SignatureDraft | null;
  file: SignatureFile | null;
  cleared: boolean;
}

interface FormSignatureProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** The signature already saved, if any. */
  savedUrl?: string;
  onChange: (change: SignatureChange) => void;
  disabled?: boolean;
  /** Filled in when "Type" is first opened, e.g. the signer's name. */
  defaultName?: string;
}

/** Every stroke as one path: strokes are only added or cleared, so no list is needed. */
function InkPath({ strokes }: Readonly<{ strokes: SignatureStroke[] }>) {
  return (
    <Path
      d={strokes.map(signatureStrokePath).join(' ')}
      stroke={INK}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

/** A drawn signature at any size: the strokes keep the pad's proportions. */
function StrokesView({
  draft,
  height,
}: Readonly<{ draft: SignatureDraft & { mode: 'draw' }; height: number }>) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox={`0 0 ${draft.width} ${draft.height}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <InkPath strokes={draft.strokes} />
    </Svg>
  );
}

function DrawPad({
  onDraft,
}: Readonly<{ onDraft: (draft: SignatureDraft | null) => void }>) {
  const [width, setWidth] = useState(0);
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);

  useEffect(() => {
    onDraft(
      strokes.length && width
        ? { mode: 'draw', width, height: PAD_HEIGHT, strokes }
        : null,
    );
    // onDraft is the sheet's setter; following it would re-send on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, width]);

  const round = (value: number) => Math.round(value * 10) / 10;
  // One finger draws. A gesture extends only the stroke it started, so one refused at the
  // stroke limit never joins onto the last stroke.
  const drawing = useRef(false);
  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .maxPointers(1)
    .onBegin(event => {
      drawing.current = signatureHasRoom(strokes);
      if (drawing.current) {
        setStrokes(current => [...current, [[round(event.x), round(event.y)]]]);
      }
    })
    .onFinalize(() => {
      drawing.current = false;
    })
    .onUpdate(event => {
      if (!drawing.current) {
        return;
      }
      setStrokes(current => {
        const last = current.at(-1);
        const lastPoint = last?.at(-1);
        if (!last || !lastPoint || !signatureHasRoom(current, 'extend')) {
          return current;
        }
        const [lastX, lastY] = lastPoint;
        if (Math.hypot(event.x - lastX, event.y - lastY) < SIGNATURE_MIN_STEP) {
          return current;
        }
        const point: [number, number] = [round(event.x), round(event.y)];
        return [...current.slice(0, -1), [...last, point]];
      });
    });

  return (
    <View>
      <GestureDetector gesture={pan}>
        <View
          style={styles.pad}
          onLayout={event =>
            setWidth(Math.round(event.nativeEvent.layout.width))
          }
          accessibilityLabel="Signature pad: sign here"
        >
          <Svg width="100%" height={PAD_HEIGHT}>
            <InkPath strokes={strokes} />
          </Svg>
          <View style={styles.baseline} pointerEvents="none" />
          {strokes.length === 0 ? (
            <Text style={styles.padHint} pointerEvents="none">
              Sign here with your finger
            </Text>
          ) : null}
        </View>
      </GestureDetector>
      <TouchableOpacity
        style={styles.linkButton}
        disabled={strokes.length === 0}
        onPress={() => setStrokes([])}
      >
        <Eraser size={16} color={strokes.length ? '#2563eb' : '#94a3b8'} />
        <Text
          style={[styles.linkText, strokes.length === 0 && styles.mutedText]}
        >
          Clear
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function TypePad({
  defaultName,
  onDraft,
  onPreview,
}: Readonly<{
  defaultName?: string;
  onDraft: (draft: SignatureDraft | null) => void;
  onPreview: (image: string) => void;
}>) {
  const [name, setName] = useState(defaultName ?? '');
  const [style, setStyle] = useState<SignatureStyle>('flowing');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const trimmed = name.trim();

  useEffect(() => {
    onDraft(trimmed ? { mode: 'type', text: trimmed, style } : null);
    setPreview('');
    onPreview('');
    if (!trimmed) {
      setError('');
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      signatureApi
        .preview({ mode: 'type', text: trimmed, style })
        .then(response => {
          if (active) {
            setPreview(response.data.image);
            onPreview(response.data.image);
            setError('');
          }
        })
        .catch((reason: unknown) => {
          if (active) {
            setError(getErrorMessage(reason));
          }
        });
    }, PREVIEW_DELAY);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // onDraft / onPreview are the sheet's setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed, style]);

  return (
    <View>
      <TextInput
        style={styles.input}
        value={name}
        maxLength={SIGNATURE_LIMITS.MAX_NAME_LENGTH}
        placeholder="Type the name to sign with"
        placeholderTextColor="#94a3b8"
        onChangeText={setName}
        autoCapitalize="words"
        accessibilityLabel="Name to sign with"
      />
      <View style={styles.chips}>
        {SIGNATURE_STYLES.map(option => (
          <TouchableOpacity
            key={option.value}
            style={[styles.chip, style === option.value && styles.chipActive]}
            onPress={() => setStyle(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: style === option.value }}
          >
            <Text
              style={[
                styles.chipText,
                style === option.value && styles.chipTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.previewBox}>
        {preview ? (
          <Image
            source={{ uri: preview }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        ) : (
          <Text style={styles.padHintStatic}>
            {trimmed ? 'Preparing preview…' : 'The signature appears here'}
          </Text>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function UploadPad({
  file,
  onFile,
}: Readonly<{
  file: SignatureFile | null;
  onFile: (file: SignatureFile) => void;
}>) {
  const choose = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.9,
      maxWidth: 2048,
      maxHeight: 2048,
      selectionLimit: 1,
    });
    if (result.errorCode) {
      Alert.alert(
        'Permission required',
        result.errorMessage ??
          'Allow access to your photos to add a signature.',
      );
      return;
    }
    const asset = result.assets?.[0];
    if (result.didCancel || !asset?.uri) {
      return;
    }
    onFile({
      uri: asset.uri,
      name: asset.fileName ?? 'signature.jpg',
      type: asset.type ?? 'image/jpeg',
    });
  };

  return (
    <View>
      <View style={styles.previewBox}>
        {file ? (
          <Image
            source={{ uri: file.uri }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        ) : (
          <Text style={styles.padHintStatic}>No picture chosen</Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.outlineButton}
        onPress={() => void choose()}
      >
        <ImagePlus size={16} color="#2563eb" />
        <Text style={styles.outlineText}>
          {file ? 'Choose another' : 'Choose from gallery'}
        </Text>
      </TouchableOpacity>
      <Text style={styles.padHintStatic}>
        A white or clear background prints best.
      </Text>
    </View>
  );
}

function SignSheet({
  visible,
  title,
  defaultName,
  onCancel,
  onDone,
}: Readonly<{
  visible: boolean;
  title: string;
  defaultName?: string;
  onCancel: () => void;
  onDone: (result: {
    draft: SignatureDraft | null;
    file: SignatureFile | null;
    typedPreview: string;
  }) => void;
}>) {
  const [mode, setMode] = useState<SignatureInputMode>('draw');
  const [draft, setDraft] = useState<SignatureDraft | null>(null);
  const [file, setFile] = useState<SignatureFile | null>(null);
  const [typedPreview, setTypedPreview] = useState('');
  // A typed signature is ready once its preview matches the current text and style.
  let ready = signatureIsReady(draft);
  if (mode === 'upload') {
    ready = Boolean(file);
  } else if (mode === 'type') {
    ready = ready && Boolean(typedPreview);
  }

  // Pressing the open tab keeps what was drawn or typed; another tab starts afresh.
  const chooseMode = (next: SignatureInputMode) => {
    if (next === mode) {
      return;
    }
    setMode(next);
    setDraft(null);
    setFile(null);
    setTypedPreview('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={styles.flex}>
        <SafeAreaView style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <TouchableOpacity onPress={onCancel} accessibilityLabel="Close">
              <X size={22} color="#475569" />
            </TouchableOpacity>
          </View>
          <View style={styles.tabs}>
            {(Object.keys(SIGNATURE_MODE_LABELS) as SignatureInputMode[]).map(
              option => (
                <TouchableOpacity
                  key={option}
                  style={[styles.tab, mode === option && styles.tabActive]}
                  onPress={() => chooseMode(option)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === option }}
                >
                  <Text
                    style={[
                      styles.tabText,
                      mode === option && styles.tabTextActive,
                    ]}
                  >
                    {SIGNATURE_MODE_LABELS[option]}
                  </Text>
                </TouchableOpacity>
              ),
            )}
          </View>
          <View style={styles.sheetBody}>
            {mode === 'draw' ? <DrawPad onDraft={setDraft} /> : null}
            {mode === 'type' ? (
              <TypePad
                defaultName={defaultName}
                onDraft={setDraft}
                onPreview={setTypedPreview}
              />
            ) : null}
            {mode === 'upload' ? (
              <UploadPad file={file} onFile={setFile} />
            ) : null}
          </View>
          <TouchableOpacity
            style={[styles.primaryButton, !ready && styles.primaryDisabled]}
            disabled={!ready}
            onPress={() =>
              onDone({
                draft: mode === 'upload' ? null : draft,
                file: mode === 'upload' ? file : null,
                typedPreview,
              })
            }
          >
            <Text style={styles.primaryText}>Use this signature</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** What the field shows: the new draft or picture, else the saved signature, else nothing. */
function fieldPreview(
  draft: SignatureDraft | null,
  file: SignatureFile | null,
  typedPreview: string,
  savedUrl: string,
): ReactNode {
  if (draft?.mode === 'draw') {
    return <StrokesView draft={draft} height={72} />;
  }
  if (draft?.mode === 'type' && !typedPreview) {
    return <ActivityIndicator color="#2563eb" />;
  }
  const uri = draft?.mode === 'type' ? typedPreview : file?.uri || savedUrl;
  return uri ? (
    <Image source={{ uri }} style={styles.fieldImage} resizeMode="contain" />
  ) : null;
}

export function FormSignature({
  label,
  required,
  hint,
  error,
  savedUrl,
  onChange,
  disabled,
  defaultName,
}: Readonly<FormSignatureProps>) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SignatureDraft | null>(null);
  const [file, setFile] = useState<SignatureFile | null>(null);
  const [typedPreview, setTypedPreview] = useState('');
  const [removed, setRemoved] = useState(false);
  const pending = Boolean(draft || file);
  const preview = fieldPreview(
    draft,
    file,
    typedPreview,
    removed ? '' : (savedUrl ?? ''),
  );

  const showsSaved = Boolean(savedUrl) && !removed;
  const remove = () => {
    setDraft(null);
    setFile(null);
    setTypedPreview('');
    const clearsSaved = !pending && showsSaved;
    if (clearsSaved) {
      setRemoved(true);
    }
    onChange({ draft: null, file: null, cleared: clearsSaved || removed });
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <View style={[styles.fieldBox, error ? styles.fieldBoxError : null]}>
        {preview ?? <Text style={styles.padHintStatic}>No signature yet</Text>}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.outlineButton}
          disabled={disabled}
          onPress={() => setOpen(true)}
        >
          <PenLine size={16} color="#2563eb" />
          <Text style={styles.outlineText}>
            {preview ? 'Sign again' : 'Add signature'}
          </Text>
        </TouchableOpacity>
        {preview ? (
          <TouchableOpacity
            style={styles.linkButton}
            disabled={disabled}
            onPress={remove}
          >
            <X size={16} color="#2563eb" />
            <Text style={styles.linkText}>
              {pending && showsSaved ? 'Undo' : 'Remove'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {open ? (
        <SignSheet
          visible
          title={label}
          defaultName={defaultName}
          onCancel={() => setOpen(false)}
          onDone={result => {
            setOpen(false);
            setDraft(result.draft);
            setFile(result.file);
            setTypedPreview(result.typedPreview);
            setRemoved(false);
            onChange({
              draft: result.draft,
              file: result.file,
              cleared: false,
            });
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '500', color: '#475569', marginBottom: 6 },
  required: { color: '#ef4444' },
  hint: { fontSize: 12, color: '#94a3b8', marginTop: 4 },
  error: { fontSize: 12, color: '#ef4444', marginTop: 4 },
  fieldBox: {
    height: 88,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  fieldBoxError: { borderColor: '#ef4444' },
  fieldImage: { width: '100%', height: 72 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  outlineText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  linkText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  mutedText: { color: '#94a3b8' },
  sheet: { flex: 1, backgroundColor: '#ffffff', padding: 16 },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  sheetBody: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  tabActive: { backgroundColor: '#ffffff' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  tabTextActive: { color: '#0f172a' },
  pad: {
    height: PAD_HEIGHT,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#cbd5e1',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  baseline: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 40,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
  },
  padHint: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 12,
    color: '#94a3b8',
  },
  padHintStatic: { fontSize: 12, color: '#94a3b8', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#1e293b',
  },
  chips: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  chip: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  chipText: { fontSize: 13, color: '#374151' },
  chipTextActive: { color: '#2563eb', fontWeight: '600' },
  previewBox: {
    height: 120,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#cbd5e1',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    padding: 8,
  },
  previewImage: { width: '100%', height: 100 },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryDisabled: { backgroundColor: '#93c5fd' },
  primaryText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
});
