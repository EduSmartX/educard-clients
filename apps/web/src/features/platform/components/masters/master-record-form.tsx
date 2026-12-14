import { useState } from 'react';
import { MapPin, SlidersHorizontal } from 'lucide-react';
import {
  dependentMasterFields,
  getFieldErrors,
  isMasterFieldLocked,
  masterFormErrors,
  masterInitialValues,
  masterPayload,
  type MasterFieldSchema,
  type MasterRecord,
  type MasterRecordValue,
  type MasterTableSchema,
  type MasterValues,
} from '@educard/shared';
import { useSaveMasterRecord } from '../../hooks';
import { ConsoleField, ConsoleLabel, SectionCard, StickyActionBar } from '../console';
import { MasterFieldInput, masterInputId } from './master-field-input';
import { MasterGeoPoint } from './master-geo-point';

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
  const input = (
    <MasterFieldInput field={field} values={values} disabled={locked} onChange={onChange} />
  );
  if (field.type === 'boolean') {
    return (
      <div className="flex items-center justify-between gap-3 self-end py-2">
        <ConsoleLabel htmlFor={masterInputId(field)}>{field.label}</ConsoleLabel>
        {input}
      </div>
    );
  }
  const hints = [showImmutableHint && 'Codes cannot change once created.', field.help_text].filter(
    Boolean
  );
  return (
    <ConsoleField
      label={field.label}
      htmlFor={masterInputId(field)}
      required={field.required && !locked}
      hint={hints.length ? hints.map((line) => <p key={String(line)}>{line}</p>) : undefined}
      error={error}
      className={field.type === 'textarea' ? 'md:col-span-2' : undefined}
    >
      {input}
    </ConsoleField>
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
  const [values, setValues] = useState<MasterValues>(() => masterInitialValues(table, record));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveMasterRecord(table.key);

  const geoNames: string[] = table.geo_point
    ? [table.geo_point.latitude, table.geo_point.longitude]
    : [];
  const detailFields = table.fields.filter((field) => !geoNames.includes(field.name));
  const geoFields = table.fields.filter((field) => geoNames.includes(field.name));
  const isLocked = (field: MasterFieldSchema) => isMasterFieldLocked(field, isNew);

  /** Set a value; fields that depend on it (a district on its state) are cleared. */
  const setValue = (name: string, value: MasterRecordValue) =>
    setValues((previous) => ({
      ...previous,
      [name]: value,
      ...Object.fromEntries(dependentMasterFields(table, name).map((field) => [field, ''])),
    }));

  const submit = () => {
    const found = masterFormErrors(table, values);
    setErrors(found);
    if (Object.keys(found).length) {
      return;
    }
    save.mutate(
      { id: record?.public_id, payload: masterPayload(table, values, isNew) },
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
      <StickyActionBar
        onCancel={onDone}
        saving={save.isPending}
        submitLabel={isNew ? `Add ${table.item_label.toLowerCase()}` : 'Save changes'}
      />
    </form>
  );
}
