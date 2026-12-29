/**
 * One extra ID card detail, with the input its type needs: a text, number or date box, a
 * drop-down for choices, a picture upload, a signature (drawn, typed in a handwriting
 * style or uploaded), or (for QR codes and barcodes) a text box with an optional picture
 * of the school's own. Details EduCard makes are only shown; the
 * verification link can be revoked for a lost card. Used by the school's card-details
 * form and the Student Edit page.
 */
import { useEffect, useId, useMemo, useRef } from 'react';
import { ImagePlus, RotateCcw, X } from 'lucide-react';
import {
  idCardFieldHint,
  idCardInputKind,
  isVerificationField,
  type IdCardFieldValue,
  type IdCardValueEntry,
} from '@educard/shared';
import { SignatureInput } from '@/components/form/signature-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PICTURE_TYPES = 'image/png,image/jpeg,image/webp';
const NOT_SET = '__not_set__';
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

function usePicturePreview(entry: IdCardValueEntry | undefined, savedUrl: string): string {
  const file = entry?.file instanceof Blob ? entry.file : null;
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => (objectUrl ? URL.revokeObjectURL(objectUrl) : undefined), [objectUrl]);
  if (objectUrl) {
    return objectUrl;
  }
  return entry?.clearFile ? '' : savedUrl;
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
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = usePicturePreview(entry, field.file_url);

  const choose = (file: File | undefined) => {
    if (file) {
      onChange({ ...entry, file, clearFile: false });
    }
  };
  let chooseLabel = optional ? 'Use your own picture' : 'Upload picture';
  if (preview) {
    chooseLabel = 'Change picture';
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {preview ? (
        <img
          src={preview}
          alt={field.label}
          className="h-16 max-w-40 rounded border bg-white object-contain p-1"
        />
      ) : (
        <div className="text-muted-foreground flex h-16 w-24 items-center justify-center rounded border border-dashed text-xs">
          No picture
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={PICTURE_TYPES}
        className="hidden"
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus className="mr-1 h-4 w-4" />
        {chooseLabel}
      </Button>
      {preview && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => onChange({ ...entry, file: null, clearFile: true })}
        >
          <X className="mr-1 h-4 w-4" />
          Remove
        </Button>
      )}
    </div>
  );
}

function ChoiceInput({
  id,
  field,
  value,
  onText,
  disabled,
}: Readonly<{
  id: string;
  field: IdCardFieldValue;
  value: string;
  onText: (text: string) => void;
  disabled?: boolean;
}>) {
  return (
    <Select
      value={value || NOT_SET}
      onValueChange={(next) => onText(next === NOT_SET ? '' : next)}
      disabled={disabled}
    >
      <SelectTrigger id={id} className="max-w-sm">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NOT_SET}>Not set</SelectItem>
        {field.choices.map((choice) => (
          <SelectItem key={choice} value={choice}>
            {choice}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DerivedValue({
  field,
  onRevoke,
  revoking,
  disabled,
}: Readonly<{
  field: IdCardFieldValue;
  onRevoke?: () => void;
  revoking?: boolean;
  disabled?: boolean;
}>) {
  const canRevoke = isVerificationField(field) && Boolean(onRevoke) && Boolean(field.text_value);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="bg-muted/50 min-w-0 flex-1 truncate rounded border px-3 py-2 text-sm">
        {field.text_value || (
          <span className="text-muted-foreground">Made when the card is printed</span>
        )}
      </p>
      {canRevoke && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || revoking}
          onClick={onRevoke}
        >
          <RotateCcw className="mr-1 h-4 w-4" />
          Revoke
        </Button>
      )}
    </div>
  );
}

export function IdCardFieldInput({
  field,
  entry,
  onChange,
  error,
  disabled,
  onRevoke,
  revoking,
}: Readonly<IdCardFieldInputProps>) {
  const id = useId();
  const kind = idCardInputKind(field);
  const hint = idCardFieldHint(field);
  const text = entry?.text ?? field.text_value;
  const onText = (next: string) => onChange({ ...entry, text: next });
  const maxLength = Math.min(field.max_length ?? MAX_TEXT, MAX_TEXT);

  let control;
  switch (kind) {
    case 'derived':
      control = (
        <DerivedValue field={field} onRevoke={onRevoke} revoking={revoking} disabled={disabled} />
      );
      break;
    case 'choice':
      control = (
        <ChoiceInput id={id} field={field} value={text} onText={onText} disabled={disabled} />
      );
      break;
    case 'image':
      control = (
        <PictureInput field={field} entry={entry} onChange={onChange} disabled={disabled} />
      );
      break;
    case 'signature':
      control = (
        <SignatureInput
          key={field.file_url}
          savedUrl={field.file_url}
          disabled={disabled}
          onChange={(change) =>
            onChange({
              ...entry,
              signature: change.draft,
              file: change.file,
              clearFile: change.cleared && !change.draft && !change.file,
            })
          }
        />
      );
      break;
    case 'code':
      control = (
        <div className="space-y-2">
          <Input
            id={id}
            value={text}
            maxLength={maxLength}
            disabled={disabled}
            className="max-w-sm"
            placeholder={
              field.value_type === 'qr' ? 'Text or link for the QR code' : 'Barcode number'
            }
            onChange={(event) => onText(event.target.value)}
          />
          <PictureInput
            field={field}
            entry={entry}
            onChange={onChange}
            disabled={disabled}
            optional
          />
        </div>
      );
      break;
    default:
      control = (
        <Input
          id={id}
          type={kind === 'date' ? 'date' : 'text'}
          inputMode={kind === 'number' ? 'decimal' : undefined}
          value={text}
          maxLength={kind === 'date' ? undefined : maxLength}
          disabled={disabled}
          className="max-w-sm"
          onChange={(event) => onText(event.target.value)}
        />
      );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={['image', 'signature', 'derived'].includes(kind) ? undefined : id}>
          {field.label}
          {field.is_required && kind !== 'derived' && (
            <>
              <span className="text-destructive ml-0.5" aria-hidden>
                *
              </span>
              <span className="sr-only"> (required)</span>
            </>
          )}
        </Label>
        {field.is_unique && kind !== 'derived' && (
          <Badge variant="outline" className="text-[10px]">
            Unique
          </Badge>
        )}
      </div>
      {control}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
