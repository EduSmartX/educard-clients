/**
 * A school design's own extra details (library ID, QR code, principal's signature, …), on
 * that design's page. Each design has its own fields: saving it adds any new
 * {{ student.extra.* }} / {{ school.extra.* }} name its HTML uses, and EduCard admins can
 * add more here and set each one's type, who fills it in and whether it is required.
 * Schools are asked for the ones the design prints. Agents see the list only.
 */
import { useEffect, useState } from 'react';
import { Copy, ListPlus, Loader2, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  guessIdCardFieldType,
  ID_CARD_FIELD_TYPE_LABELS,
  type IdCardFieldLevel,
  type IdCardFieldPayload,
  type IdCardFieldSource,
  type IdCardFieldType,
  type PlatformIdCardField,
} from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useRole } from '@/hooks/use-role';
import { useDeleteIdCardField, useIdCardFields, useSaveIdCardField } from '../../hooks';
import {
  ConsoleButton as Button,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
  ConsoleTextarea as Textarea,
  LoadError,
  SectionCard,
  StatusPill,
} from '../console';

const TYPES = Object.keys(ID_CARD_FIELD_TYPE_LABELS) as IdCardFieldType[];
const PICTURE_TYPES = new Set<IdCardFieldType>(['image', 'signature', 'qr', 'barcode']);
/** Only a picture: no typed value, and EduCard cannot make one from other details. */
const PICTURE_ONLY = new Set<IdCardFieldType>(['image', 'signature']);
const LEVEL_LABELS: Record<IdCardFieldLevel, string> = {
  student: 'Each student',
  organization: 'The school (same on every card)',
};
const SOURCE_LABELS: Record<IdCardFieldSource, string> = {
  school: 'The school fills it in',
  derived: 'EduCard makes it from other details',
};

interface FieldValues {
  key: string;
  label: string;
  level: IdCardFieldLevel;
  value_type: IdCardFieldType;
  source: IdCardFieldSource;
  derive_from: string;
  choices: string;
  max_length: string;
  is_required: boolean;
  is_unique: boolean;
  help_text: string;
  display_order: number;
  is_active: boolean;
}

const EMPTY: FieldValues = {
  key: '',
  label: '',
  level: 'student',
  value_type: 'text',
  source: 'school',
  derive_from: '',
  choices: '',
  max_length: '',
  is_required: true,
  is_unique: false,
  help_text: '',
  display_order: 0,
  is_active: true,
};

function valuesOf(field: PlatformIdCardField): FieldValues {
  return {
    ...field,
    choices: field.choices.join('\n'),
    max_length: field.max_length ? String(field.max_length) : '',
  };
}

function payloadOf(values: FieldValues): IdCardFieldPayload {
  const derived = values.source === 'derived';
  return {
    key: values.key.trim(),
    label: values.label.trim(),
    level: values.level,
    value_type: values.value_type,
    source: values.source,
    derive_from: derived ? values.derive_from.trim() : '',
    choices:
      values.value_type === 'choice'
        ? values.choices
            .split('\n')
            .map((choice) => choice.trim())
            .filter(Boolean)
        : [],
    max_length: values.max_length ? Number(values.max_length) : null,
    is_required: values.is_required,
    is_unique: values.level === 'student' && !derived && values.is_unique,
    help_text: values.help_text.trim(),
    display_order: Number(values.display_order) || 0,
    is_active: values.is_active,
  };
}

/** What to put in the card HTML for this field. */
function snippetOf(field: Pick<PlatformIdCardField, 'key' | 'level' | 'value_type'>): string {
  const name = `${field.level === 'organization' ? 'school' : 'student'}.extra.${field.key}`;
  return PICTURE_TYPES.has(field.value_type)
    ? `{% if ${name} %}<img src="{{ ${name} }}" alt="">{% endif %}`
    : `{{ ${name} }}`;
}

function Choice<T extends string>({
  id,
  value,
  labels,
  onChange,
  disabled,
}: Readonly<{
  id: string;
  value: T;
  labels: Record<T, string>;
  onChange: (value: T) => void;
  disabled?: boolean;
}>) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)} disabled={disabled}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(labels) as T[]).map((option) => (
          <SelectItem key={option} value={option}>
            {labels[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SwitchRow({
  id,
  label,
  checked,
  onChange,
  disabled,
}: Readonly<{
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}>) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

function FieldDialog({
  organization,
  design,
  field,
  onClose,
}: Readonly<{
  organization: string;
  design: string;
  /** Field to edit; null to add; undefined keeps the dialog closed. */
  field: PlatformIdCardField | null | undefined;
  onClose: () => void;
}>) {
  const open = field !== undefined;
  const [values, setValues] = useState(EMPTY);
  const [typeChosen, setTypeChosen] = useState(false);
  const save = useSaveIdCardField();
  const set = (patch: Partial<FieldValues>) => setValues((current) => ({ ...current, ...patch }));
  const locked = Boolean(field?.has_value);
  const derived = values.source === 'derived';

  useEffect(() => {
    if (open) {
      setValues(field ? valuesOf(field) : EMPTY);
      setTypeChosen(false);
    }
  }, [open, field]);

  const setType = (value_type: IdCardFieldType) =>
    set({ value_type, ...(PICTURE_ONLY.has(value_type) ? { source: 'school' as const } : {}) });

  /** A new field takes its type from the key (signature, seal, …) until one is picked. */
  const setKey = (raw: string) => {
    const key = raw.toLowerCase();
    set({ key });
    if (!field && !typeChosen) {
      setType(guessIdCardFieldType(key));
    }
  };

  const submit = () =>
    save.mutate(
      {
        id: field?.public_id,
        payload: { ...payloadOf(values), ...(field ? {} : { organization, design }) },
      },
      { onSuccess: onClose }
    );

  // Once values are filled in, a field keeps its kind of value (picture or typed), as the
  // server requires: those values would print wrongly as the other kind.
  const savedPicture = field ? PICTURE_ONLY.has(field.value_type) : false;
  const typeLabels = Object.fromEntries(
    TYPES.filter((type) => !locked || PICTURE_ONLY.has(type) === savedPicture).map((type) => [
      type,
      ID_CARD_FIELD_TYPE_LABELS[type],
    ])
  ) as Record<IdCardFieldType, string>;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{field ? 'Edit card field' : 'Add card field'}</DialogTitle>
          <DialogDescription>
            Printed on this design&apos;s cards as{' '}
            {snippetOf({ ...values, key: values.key || 'key' })}
          </DialogDescription>
        </DialogHeader>
        {/* Locked while saving, so what is sent is what the form shows when it closes. */}
        <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="field-label">Label *</Label>
              <Input
                id="field-label"
                value={values.label}
                placeholder="Library ID"
                onChange={(event) => set({ label: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="field-key">Key *</Label>
              <Input
                id="field-key"
                value={values.key}
                disabled={locked}
                placeholder="library_id"
                onChange={(event) => setKey(event.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="field-level">Filled in for</Label>
            <Choice
              id="field-level"
              value={values.level}
              labels={LEVEL_LABELS}
              disabled={locked}
              onChange={(level) => set({ level })}
            />
            {locked && (
              <p className="text-2xs text-slate-500">
                The key, who it is for, and whether it is a picture cannot change once values are
                filled in.
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="field-type">Type</Label>
              <Choice
                id="field-type"
                value={values.value_type}
                labels={typeLabels}
                onChange={(value_type) => {
                  setTypeChosen(true);
                  setType(value_type);
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="field-source">Value</Label>
              <Choice
                id="field-source"
                value={values.source}
                labels={SOURCE_LABELS}
                disabled={PICTURE_ONLY.has(values.value_type)}
                onChange={(source) => set({ source })}
              />
            </div>
          </div>
          {derived && (
            <div className="space-y-2">
              <Label htmlFor="field-derive">Made from *</Label>
              <Input
                id="field-derive"
                value={values.derive_from}
                placeholder={values.level === 'student' ? '{verify_url}' : '{school_code}'}
                onChange={(event) => set({ derive_from: event.target.value })}
              />
              <p className="text-2xs text-slate-500">
                {values.level === 'student'
                  ? '{verify_url} makes a verification link; or combine student details, e.g. {school_code}-{admission_number}.'
                  : 'School details such as {school_code}, {school_name} or {academic_year}.'}
              </p>
            </div>
          )}
          {values.value_type === 'choice' && (
            <div className="space-y-2">
              <Label htmlFor="field-choices">Choices * (one per line)</Label>
              <Textarea
                id="field-choices"
                rows={4}
                value={values.choices}
                onChange={(event) => set({ choices: event.target.value })}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="field-max">Longest value</Label>
              <Input
                id="field-max"
                type="number"
                min={1}
                max={500}
                value={values.max_length}
                placeholder="500"
                disabled={PICTURE_ONLY.has(values.value_type)}
                onChange={(event) => set({ max_length: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="field-order">Display order</Label>
              <Input
                id="field-order"
                type="number"
                value={values.display_order}
                onChange={(event) => set({ display_order: Number(event.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="field-help">Help for the school</Label>
            <Input
              id="field-help"
              value={values.help_text}
              onChange={(event) => set({ help_text: event.target.value })}
            />
          </div>
          <div className="space-y-3 rounded-[7px] border border-slate-200 p-3">
            <SwitchRow
              id="field-required"
              label="Required before proofs and printing"
              checked={values.is_required}
              onChange={(is_required) => set({ is_required })}
            />
            <SwitchRow
              id="field-unique"
              label="No two students may share a value"
              checked={values.is_unique}
              disabled={values.level !== 'student' || derived}
              onChange={(is_unique) => set({ is_unique })}
            />
            <SwitchRow
              id="field-active"
              label="Switched on (off: never asked for or printed)"
              checked={values.is_active}
              onChange={(is_active) => set({ is_active })}
            />
          </div>
        </fieldset>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={save.isPending || !values.label.trim() || !values.key.trim()}
          >
            {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FieldRow({
  field,
  canEdit,
  onEdit,
  onDelete,
}: Readonly<{
  field: PlatformIdCardField;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}>) {
  const snippet = snippetOf(field);
  const copy = () =>
    void navigator.clipboard.writeText(snippet).then(() => toast.success('Copied'));
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {field.label}
          <StatusPill tone="slate">{ID_CARD_FIELD_TYPE_LABELS[field.value_type]}</StatusPill>
          <StatusPill tone={field.level === 'student' ? 'blue' : 'violet'}>
            {field.level === 'student' ? 'Each student' : 'School'}
          </StatusPill>
          {field.source === 'derived' && <StatusPill tone="teal">Made by EduCard</StatusPill>}
          {field.is_required && <StatusPill tone="amber">Required</StatusPill>}
          {field.is_unique && <StatusPill tone="slate">Unique</StatusPill>}
          {!field.is_active && <StatusPill tone="rose">Switched off</StatusPill>}
        </p>
        {field.on_design && !field.is_active && (
          <p className="text-xs text-rose-700">
            This design prints it, so its cards cannot be sent or printed until it is switched on
            (or removed from the HTML).
          </p>
        )}
        <button
          type="button"
          onClick={copy}
          className="text-2xs flex max-w-full items-center gap-1 truncate font-mono text-slate-500 hover:text-slate-800"
          title="Copy for the card HTML"
        >
          <Copy className="h-3 w-3 flex-shrink-0" aria-hidden />
          <span className="truncate">{snippet}</span>
        </button>
      </div>
      {canEdit && (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${field.label}`}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete} aria-label={`Remove ${field.label}`}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
    </li>
  );
}

/**
 * On a school's design page: every extra field of this design. The ones its HTML prints
 * come first; fields added here but not yet in the HTML follow, to copy into it.
 */
export function IdCardFieldsPanel({
  organization,
  design,
}: Readonly<{ organization: string; design: string }>) {
  const { isEducardAdmin } = useRole();
  const query = useIdCardFields(organization, design);
  const { data, isLoading } = query;
  const failed = query.isError && !data;
  const remove = useDeleteIdCardField();
  const [editing, setEditing] = useState<PlatformIdCardField | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<PlatformIdCardField | null>(null);
  const fields = (data ?? []).filter((field) => field.on_design);
  const others = (data ?? []).filter((field) => !field.on_design);
  const row = (field: PlatformIdCardField) => (
    <FieldRow
      key={field.public_id}
      field={field}
      canEdit={isEducardAdmin}
      onEdit={() => setEditing(field)}
      onDelete={() => setDeleting(field)}
    />
  );

  return (
    <SectionCard
      title="Extra card fields"
      description="Details beyond the standard ones that this design prints"
      icon={ListPlus}
      action={
        isEducardAdmin ? (
          <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
            Add field
          </Button>
        ) : undefined
      }
    >
      {isLoading && <Skeleton className="h-20 w-full" />}
      {failed && (
        <LoadError
          what="this design's card fields"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      )}
      {!isLoading && !failed && fields.length === 0 && (
        <p className="text-sm text-slate-500">
          This design prints no extra details yet. Use {'{{ student.extra.library_id }}'} or{' '}
          {'{{ school.extra.principal_signature }}'} in the card HTML and save: the field is added
          here to set up.
        </p>
      )}
      {fields.length > 0 && <ul className="divide-y divide-slate-100">{fields.map(row)}</ul>}
      {others.length > 0 && (
        <div className="mt-4 space-y-1 border-t border-slate-100 pt-4">
          <p className="text-sm font-medium">Added, not in the HTML yet</p>
          <p className="text-xs text-slate-500">
            This design&apos;s fields that its HTML does not print yet. Copy one into the HTML to
            print it and ask the school for it.
          </p>
          <ul className="divide-y divide-slate-100">{others.map(row)}</ul>
        </div>
      )}

      <FieldDialog
        organization={organization}
        design={design}
        field={editing}
        onClose={() => setEditing(undefined)}
      />
      <DeleteConfirmationDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        itemName={deleting?.label ?? ''}
        description="Its values are removed. If this design's HTML still prints it, drop it there first."
        isDeleting={remove.isPending}
        onConfirm={() =>
          deleting && remove.mutate(deleting.public_id, { onSuccess: () => setDeleting(null) })
        }
      />
    </SectionCard>
  );
}
