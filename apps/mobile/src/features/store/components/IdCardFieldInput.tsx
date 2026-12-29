/**
 * One extra ID card detail on mobile, with the input its type needs: a text, number or
 * date field, a drop-down for choices, a picture from the gallery, a signature, or (for
 * QR codes and barcodes) a text field with an optional picture of the school's own. Details EduCard
 * makes are only shown; the verification link can be revoked for a lost card.
 */
import {
  idCardFieldHint,
  idCardInputKind,
  isVerificationField,
  type IdCardFieldValue,
  type IdCardValueEntry,
} from '@educard/shared';
import { ImagePlus, RotateCcw, X } from 'lucide-react-native';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  FormDatePicker,
  FormDropdown,
  FormInput,
  FormSignature,
} from '@/components/forms';
import { getMediaUrl } from '@/constants/config';

import { pickStoreImage } from '../utils/pick-image';
import { storeStyles as s } from './store-styles';

const NOT_SET = '';
const MAX_TEXT = 500;

interface IdCardFieldInputProps {
  field: IdCardFieldValue;
  entry: IdCardValueEntry | undefined;
  onChange: (entry: IdCardValueEntry) => void;
  error?: string;
  disabled?: boolean;
  /** Shown for the verification link only: issues a new code so the old card fails. */
  onRevoke?: () => void;
  revoking?: boolean;
}

function picturePreview(
  entry: IdCardValueEntry | undefined,
  savedUrl: string,
): string | undefined {
  const file = entry?.file;
  if (file && typeof file === 'object' && 'uri' in file) {
    return file.uri;
  }
  return entry?.clearFile ? undefined : getMediaUrl(savedUrl);
}

function PictureInput({
  field,
  entry,
  onChange,
  disabled,
  optional,
}: Readonly<{
  field: IdCardFieldValue;
  entry: IdCardValueEntry | undefined;
  onChange: (entry: IdCardValueEntry) => void;
  disabled?: boolean;
  optional?: boolean;
}>) {
  const preview = picturePreview(entry, field.file_url);
  const choose = async () => {
    const file = await pickStoreImage();
    if (file) {
      onChange({ ...entry, file, clearFile: false });
    }
  };
  let chooseLabel = 'Upload picture';
  if (preview) {
    chooseLabel = 'Change picture';
  } else if (optional) {
    chooseLabel = 'Use your own picture';
  }

  return (
    <View style={styles.pictureRow}>
      {preview ? (
        <Image
          source={{ uri: preview }}
          style={styles.picture}
          resizeMode="contain"
        />
      ) : (
        <View style={[styles.picture, styles.noPicture]}>
          <Text style={s.hint}>No picture</Text>
        </View>
      )}
      <View style={styles.pictureActions}>
        <TouchableOpacity
          style={s.secondaryButton}
          disabled={disabled}
          onPress={() => void choose()}
        >
          <ImagePlus size={14} color="#2563eb" />
          <Text style={s.secondaryButtonText}>{chooseLabel}</Text>
        </TouchableOpacity>
        {preview ? (
          <TouchableOpacity
            style={s.secondaryButton}
            disabled={disabled}
            onPress={() => onChange({ ...entry, file: null, clearFile: true })}
          >
            <X size={14} color="#2563eb" />
            <Text style={s.secondaryButtonText}>Remove</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function Heading({ field }: Readonly<{ field: IdCardFieldValue }>) {
  return (
    <Text style={s.label}>
      {field.label}
      {field.is_required && field.source !== 'derived' ? (
        <Text style={styles.required}> *</Text>
      ) : null}
    </Text>
  );
}

/** Made by EduCard: shown only, with Revoke for the verification link. */
function DerivedValue({
  field,
  hint,
  disabled,
  onRevoke,
  revoking,
}: Readonly<
  Pick<
    IdCardFieldInputProps,
    'field' | 'disabled' | 'onRevoke' | 'revoking'
  > & {
    hint?: string;
  }
>) {
  const canRevoke =
    isVerificationField(field) &&
    Boolean(onRevoke) &&
    Boolean(field.text_value);
  return (
    <View style={s.field}>
      <Heading field={field} />
      <Text style={styles.derived} numberOfLines={2}>
        {field.text_value || 'Made when the card is printed'}
      </Text>
      {hint ? <Text style={[s.hint, styles.hint]}>{hint}</Text> : null}
      {canRevoke ? (
        <TouchableOpacity
          style={[s.secondaryButton, styles.revoke]}
          disabled={disabled || revoking}
          onPress={onRevoke}
        >
          <RotateCcw size={14} color="#2563eb" />
          <Text style={s.secondaryButtonText}>Revoke</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const CODE_PLACEHOLDERS: Partial<
  Record<IdCardFieldValue['value_type'], string>
> = {
  qr: 'Text or link for the QR code',
  barcode: 'Barcode number',
};

/** A text or number box; a QR code or barcode can also take the school's own picture. */
function TextValue({
  field,
  entry,
  onChange,
  error,
  disabled,
  hint,
}: Readonly<
  Pick<
    IdCardFieldInputProps,
    'field' | 'entry' | 'onChange' | 'error' | 'disabled'
  > & { hint?: string }
>) {
  const kind = idCardInputKind(field);
  const input = (
    <FormInput
      label={field.label}
      required={field.is_required}
      value={entry?.text ?? field.text_value}
      onChangeText={next => onChange({ ...entry, text: next })}
      maxLength={Math.min(field.max_length ?? MAX_TEXT, MAX_TEXT)}
      keyboardType={kind === 'number' ? 'decimal-pad' : 'default'}
      editable={!disabled}
      hint={hint}
      error={error}
      placeholder={CODE_PLACEHOLDERS[field.value_type]}
    />
  );
  if (kind !== 'code') {
    return input;
  }
  return (
    <View style={s.field}>
      {input}
      <PictureInput
        field={field}
        entry={entry}
        onChange={onChange}
        disabled={disabled}
        optional
      />
    </View>
  );
}

/** Picks the input for the field's type; each type's input is its own component. */
export function IdCardFieldInput({
  field,
  entry,
  onChange,
  error,
  disabled,
  onRevoke,
  revoking,
}: Readonly<IdCardFieldInputProps>) {
  const kind = idCardInputKind(field);
  const hint = idCardFieldHint(field) || undefined;
  const text = entry?.text ?? field.text_value;
  const onText = (next: string) => onChange({ ...entry, text: next });

  if (kind === 'derived') {
    return (
      <DerivedValue
        field={field}
        hint={hint}
        disabled={disabled}
        onRevoke={onRevoke}
        revoking={revoking}
      />
    );
  }

  if (kind === 'choice') {
    return (
      <View style={s.field}>
        <FormDropdown
          label={field.label}
          required={field.is_required}
          value={text}
          options={[
            { value: NOT_SET, label: 'Not set' },
            ...field.choices.map(choice => ({ value: choice, label: choice })),
          ]}
          onChange={onText}
          error={error}
          disabled={disabled}
        />
        {hint ? <Text style={s.hint}>{hint}</Text> : null}
      </View>
    );
  }

  if (kind === 'date') {
    return (
      <FormDatePicker
        label={field.label}
        required={field.is_required}
        value={text}
        onChange={onText}
        error={error}
        disabled={disabled}
      />
    );
  }

  if (kind === 'signature') {
    return (
      <FormSignature
        key={field.file_url}
        label={field.label}
        required={field.is_required}
        hint={hint}
        error={error}
        savedUrl={getMediaUrl(field.file_url) || undefined}
        disabled={disabled}
        onChange={change =>
          onChange({
            ...entry,
            signature: change.draft,
            file: change.file,
            clearFile: change.cleared && !change.draft && !change.file,
          })
        }
      />
    );
  }

  if (kind === 'image') {
    return (
      <View style={s.field}>
        <Heading field={field} />
        <PictureInput
          field={field}
          entry={entry}
          onChange={onChange}
          disabled={disabled}
        />
        {hint ? <Text style={[s.hint, styles.hint]}>{hint}</Text> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}
      </View>
    );
  }

  return (
    <TextValue
      field={field}
      entry={entry}
      onChange={onChange}
      error={error}
      disabled={disabled}
      hint={hint}
    />
  );
}

const styles = StyleSheet.create({
  required: { color: '#ef4444' },
  hint: { marginTop: 4 },
  derived: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: '#334155',
  },
  revoke: { alignSelf: 'flex-start', marginTop: 8 },
  pictureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  picture: {
    width: 96,
    height: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  noPicture: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  pictureActions: { gap: 8 },
});
