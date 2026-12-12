import { useState } from 'react';
import { Loader2, MapPin, SlidersHorizontal } from 'lucide-react';
import {
  getFieldErrors,
  type MasterFieldSchema,
  type MasterRecord,
  type MasterRecordValue,
  type MasterTableSchema,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useSaveMasterRecord } from '../../hooks';
import { SectionCard } from '../common';
import { CONSOLE_LABEL, CONSOLE_PRIMARY_BUTTON, CONSOLE_SECONDARY_BUTTON } from '../console';
import { MasterFieldInput, masterInputId, type MasterValues } from './master-field-input';
import { MasterGeoPoint } from './master-geo-point';

function initialValues(table: MasterTableSchema, record: MasterRecord | null): MasterValues {
  return Object.fromEntries(
    table.fields.map((field) => {
      const current = record?.[field.name];
      if (current !== undefined && current !== null) {
        return [field.name, current];
      }
      if (field.type === 'boolean') {
        return [field.name, false];
      }
      if (field.type === 'choice') {
        return [field.name, field.choices[0]?.value ?? ''];
      }
      return [field.name, field.type === 'number' ? 0 : ''];
    })
  );
}

/** Required-field check; the backend validates uniqueness and formats. */
function validate(table: MasterTableSchema, values: MasterValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of table.fields) {
    const value = values[field.name];
    if (field.required && !field.read_only && (value === '' || value === null)) {
      errors[field.name] = `${field.label} is required`;
    }
  }
  return errors;
}

interface FieldRowProps {
  field: MasterFieldSchema;
  values: MasterValues;
  locked: boolean;
  showImmutableHint: boolean;
  error?: string;
  onChange: (value: MasterRecordValue) => void;
}

function FieldRow({
  field,
  values,
  locked,
  showImmutableHint,
  error,
  onChange,
}: Readonly<FieldRowProps>) {
  const isBoolean = field.type === 'boolean';
  return (
    <div
      className={cn(
        isBoolean ? 'flex items-center justify-between gap-3 self-end py-2' : 'space-y-1.5',
        field.type === 'textarea' && 'md:col-span-2'
      )}
    >
      <Label htmlFor={masterInputId(field)} className={CONSOLE_LABEL}>
        {field.label}
        {field.required && !locked ? <span className="text-rose-500"> *</span> : ''}
      </Label>
      <MasterFieldInput field={field} values={values} disabled={locked} onChange={onChange} />
      {!isBoolean && (
        <>
          {showImmutableHint && (
            <p className="text-2xs text-slate-500">Codes cannot change once created.</p>
          )}
          {field.help_text && <p className="text-2xs text-slate-500">{field.help_text}</p>}
          {error && <p className="text-2xs text-rose-600">{error}</p>}
        </>
      )}
    </div>
  );
}

interface MasterRecordFormProps {
  table: MasterTableSchema;
  /** The record to edit, or null to add one. */
  record: MasterRecord | null;
  onDone: () => void;
}

/**
 * Add / edit form for any master table, built from the schema the backend sends: one
 * component serves every master. Coordinates (geo_point) get their own card with a
 * Google Maps lookup.
 */
export function MasterRecordForm({ table, record, onDone }: Readonly<MasterRecordFormProps>) {
  const isNew = record === null;
  const [values, setValues] = useState<MasterValues>(() => initialValues(table, record));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveMasterRecord(table.key);

  const geoNames: string[] = table.geo_point
    ? [table.geo_point.latitude, table.geo_point.longitude]
    : [];
  const detailFields = table.fields.filter((field) => !geoNames.includes(field.name));
  const geoFields = table.fields.filter((field) => geoNames.includes(field.name));
  const isLocked = (field: MasterFieldSchema) => field.read_only || (field.immutable && !isNew);

  /** Set a value; fields that depend on it (a district on its state) are cleared. */
  const setValue = (name: string, value: MasterRecordValue) =>
    setValues((previous) => ({
      ...previous,
      [name]: value,
      ...Object.fromEntries(
        table.fields.filter((field) => field.depends_on === name).map((field) => [field.name, ''])
      ),
    }));

  const submit = () => {
    const found = validate(table, values);
    setErrors(found);
    if (Object.keys(found).length) {
      return;
    }
    const payload = Object.fromEntries(
      table.fields
        .filter((field) => !isLocked(field))
        .map((field) => [field.name, values[field.name]])
    );
    save.mutate(
      { id: record?.public_id, payload },
      { onSuccess: onDone, onError: (error) => setErrors(getFieldErrors(error)) }
    );
  };

  const renderFields = (fields: MasterFieldSchema[]) => (
    <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
      {fields.map((field) => (
        <FieldRow
          key={field.name}
          field={field}
          values={values}
          locked={isLocked(field)}
          showImmutableHint={field.immutable && !isNew}
          error={errors[field.name]}
          onChange={(value) => setValue(field.name, value)}
        />
      ))}
    </div>
  );

  return (
    <form
      className="space-y-4 pb-20"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <SectionCard title="Details" icon={SlidersHorizontal}>
        {renderFields(detailFields)}
      </SectionCard>
      {geoFields.length > 0 && (
        <SectionCard
          title="Location"
          description="Optional centre point. Pick the state and district first for a better match."
          icon={MapPin}
        >
          <div className="space-y-4">
            <MasterGeoPoint
              table={table}
              values={values}
              disabled={save.isPending}
              onLocate={(latitude, longitude) => {
                if (table.geo_point) {
                  setValue(table.geo_point.latitude, latitude);
                  setValue(table.geo_point.longitude, longitude);
                }
              }}
            />
            {renderFields(geoFields)}
          </div>
        </SectionCard>
      )}
      {/* Right padding keeps the buttons clear of the floating help bubble. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 py-2.5 pr-4 pl-4 backdrop-blur sm:pr-24 lg:pl-[206px]">
        <div className="flex justify-end gap-2">
          <Button type="button" className={CONSOLE_SECONDARY_BUTTON} onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" className={CONSOLE_PRIMARY_BUTTON} disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
            {isNew ? `Add ${table.item_label.toLowerCase()}` : 'Save changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}
