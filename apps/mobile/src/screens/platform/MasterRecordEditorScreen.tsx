/**
 * Add or edit a record of any master table (EduCard admins). The form is built from the
 * master's schema, as on the web console, so a new master needs no new screen. The
 * rules (starting values, required fields, what is sent, locked codes) are the web's,
 * from @educard/shared. A master with a geo point gets a Location card that can fill
 * the coordinates from Google.
 */

import {
  INDIA_STATE_NAMES,
  dependentMasterFields,
  getFieldErrors,
  getIndiaDistricts,
  isMasterFieldLocked,
  masterFormErrors,
  masterInitialValues,
  masterPayload,
  masterPlaceQuery,
  masterRecordName,
  type MasterFieldSchema,
  type MasterRecord,
  type MasterRecordValue,
  type MasterTableSchema,
  type MasterValues,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { MapPin, SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import {
  Linking,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { FormInput } from '@/components/forms';
import { SearchableSelect } from '@/components/ui';
import {
  PlatformDetailScreen,
  Section,
  useMasterRecord,
  useMasterTables,
  useSaveMasterRecord,
} from '@/features/platform';
import {
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { geocodePlace, isPlaceLookupEnabled } from '@/lib/location';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { showToast } from '@/utils/toast';

/** Picker options that keep a saved value missing from the bundled list (older free text). */
const pickerOptions = (choices: readonly string[], current: string) =>
  (current && !choices.includes(current) ? [current, ...choices] : choices).map(
    choice => ({ value: choice, label: choice }),
  );

function FieldError({ error }: Readonly<{ error?: string }>) {
  return error ? (
    <Text style={platformStyles.dangerButtonText}>{error}</Text>
  ) : null;
}

interface MasterFieldProps {
  field: MasterFieldSchema;
  /** Every value of the form: a district reads the state it depends on. */
  values: MasterValues;
  locked: boolean;
  isNew: boolean;
  error?: string;
  onChange: (value: MasterRecordValue) => void;
}

/** The input a master field's schema type asks for. */
function MasterField({
  field,
  values,
  locked,
  isNew,
  error,
  onChange,
}: Readonly<MasterFieldProps>) {
  const value = values[field.name];
  const text = value === null || value === undefined ? '' : String(value);
  const label = `${field.label}${field.required && !locked ? ' *' : ''}`;
  const hint =
    [
      field.immutable && !isNew && 'Codes cannot change once created.',
      field.help_text,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  switch (field.type) {
    case 'boolean':
      return (
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{field.label}</Text>
          <Switch
            value={Boolean(value)}
            disabled={locked}
            onValueChange={onChange}
            trackColor={{ false: '#e2e8f0', true: '#c4b5fd' }}
            thumbColor={value ? PLATFORM_PRIMARY : '#94a3b8'}
          />
        </View>
      );
    case 'choice':
    case 'state':
    case 'district': {
      const state = field.depends_on
        ? String(values[field.depends_on] ?? '')
        : '';
      let options = field.choices;
      let placeholder = `Select ${field.label.toLowerCase()}`;
      if (field.type === 'state') {
        options = pickerOptions(INDIA_STATE_NAMES, text);
      } else if (field.type === 'district') {
        options = pickerOptions(getIndiaDistricts(state), text);
        placeholder = state ? 'Select district' : 'Select a state first';
      }
      return (
        <View>
          <SearchableSelect
            label={label}
            options={options}
            value={text}
            onValueChange={onChange}
            placeholder={placeholder}
            disabled={locked || (field.type === 'district' && !state)}
          />
          <FieldError error={error} />
          {hint ? <Text style={platformStyles.meta}>{hint}</Text> : null}
        </View>
      );
    }
    case 'number':
      return (
        <FormInput
          label={label}
          keyboardType="number-pad"
          value={text}
          editable={!locked}
          error={error}
          hint={hint}
          onChangeText={next =>
            onChange(next === '' ? '' : Number.parseInt(next, 10) || 0)
          }
        />
      );
    case 'decimal':
      return (
        <FormInput
          label={label}
          keyboardType="decimal-pad"
          value={text}
          editable={!locked}
          error={error}
          hint={hint}
          onChangeText={onChange}
        />
      );
    default:
      return (
        <FormInput
          label={label}
          multiline={field.type === 'textarea'}
          value={text}
          editable={!locked}
          error={error}
          hint={hint}
          onChangeText={onChange}
        />
      );
  }
}

/** "Find centre on Google Maps" and "View on map" for a master with a geo point. */
function GeoPointActions({
  table,
  values,
  disabled,
  onLocate,
}: Readonly<{
  table: MasterTableSchema;
  values: MasterValues;
  disabled: boolean;
  onLocate: (latitude: string, longitude: string) => void;
}>) {
  const [isLocating, setIsLocating] = useState(false);
  if (!table.geo_point) {
    return null;
  }
  const latitude = String(values[table.geo_point.latitude] ?? '');
  const longitude = String(values[table.geo_point.longitude] ?? '');
  const query = masterPlaceQuery(table, values);

  const locate = async () => {
    setIsLocating(true);
    try {
      const place = await geocodePlace(query);
      onLocate(place.latitude, place.longitude);
      showToast('success', `Centre set to ${place.formattedAddress}`);
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Could not find this place',
      );
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <View style={styles.geo}>
      <View style={platformStyles.actions}>
        {isPlaceLookupEnabled ? (
          <TouchableOpacity
            style={[
              platformStyles.outlineButton,
              (disabled || isLocating) && platformStyles.disabled,
            ]}
            disabled={disabled || isLocating}
            onPress={() => void locate()}
          >
            <Text style={platformStyles.outlineButtonText}>
              {isLocating ? 'Finding…' : 'Find centre on Google Maps'}
            </Text>
          </TouchableOpacity>
        ) : null}
        {latitude && longitude ? (
          <TouchableOpacity
            style={platformStyles.choiceButton}
            onPress={() =>
              void Linking.openURL(
                `https://www.google.com/maps?q=${latitude},${longitude}`,
              )
            }
          >
            <Text style={platformStyles.choiceButtonText}>View on map</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={platformStyles.meta}>Looks up “{query}”.</Text>
    </View>
  );
}

function MasterForm({
  table,
  record,
}: Readonly<{ table: MasterTableSchema; record: MasterRecord | null }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const isNew = record === null;
  const [values, setValues] = useState<MasterValues>(() =>
    masterInitialValues(table, record),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveMasterRecord(table.key);

  const geoNames: string[] = table.geo_point
    ? [table.geo_point.latitude, table.geo_point.longitude]
    : [];
  const detailFields = table.fields.filter(
    field => !geoNames.includes(field.name),
  );
  const geoFields = table.fields.filter(field => geoNames.includes(field.name));

  /** Set a value; fields that depend on it (a district on its state) are cleared. */
  const setValue = (name: string, value: MasterRecordValue) => {
    setValues(previous => ({
      ...previous,
      [name]: value,
      ...Object.fromEntries(
        dependentMasterFields(table, name).map(field => [field, '']),
      ),
    }));
    setErrors(current => ({ ...current, [name]: '' }));
  };

  const submit = () => {
    const found = masterFormErrors(table, values);
    setErrors(found);
    if (Object.keys(found).length) {
      return;
    }
    save.mutate(
      { id: record?.public_id, payload: masterPayload(table, values, isNew) },
      {
        onSuccess: () => navigation.goBack(),
        // Backend field errors (e.g. a code already used) go under the field.
        onError: error => setErrors(getFieldErrors(error)),
      },
    );
  };

  const renderFields = (fields: MasterFieldSchema[]) =>
    fields.map(field => (
      <MasterField
        key={field.name}
        field={field}
        values={values}
        locked={isMasterFieldLocked(field, isNew)}
        isNew={isNew}
        error={errors[field.name] || undefined}
        onChange={value => setValue(field.name, value)}
      />
    ));

  return (
    <>
      <Section title="Details" icon={SlidersHorizontal}>
        {renderFields(detailFields)}
      </Section>
      {geoFields.length > 0 ? (
        <Section
          title="Location"
          icon={MapPin}
          hint="Optional centre point. Pick the state and district first for a better match."
        >
          <GeoPointActions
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
        </Section>
      ) : null}
      <TouchableOpacity
        style={[
          platformStyles.button,
          save.isPending && platformStyles.disabled,
        ]}
        disabled={save.isPending}
        onPress={submit}
      >
        <Text style={platformStyles.buttonText}>
          {isNew ? `Add ${table.item_label.toLowerCase()}` : 'Save changes'}
        </Text>
      </TouchableOpacity>
    </>
  );
}

export default function MasterRecordEditorScreen() {
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformMasterRecord'>>();
  const { masterKey, recordId } = params;
  const isNew = !recordId;
  const tables = useMasterTables();
  const record = useMasterRecord(masterKey, recordId);
  const table = tables.data?.find(item => item.key === masterKey);
  const itemLabel = table?.item_label.toLowerCase() ?? 'record';
  const recordName =
    table && record.data ? masterRecordName(table, record.data) : '';

  // Not addable here, or the record is gone: say so instead of an empty form.
  const unavailable = !table || (isNew ? !table.allow_create : !record.data);
  let notFoundMessage = 'Record not found';
  if (!table) {
    notFoundMessage = 'This master table is not available';
  } else if (isNew) {
    notFoundMessage = 'Records cannot be added to this master';
  }

  return (
    <PlatformDetailScreen
      title={isNew ? `Add ${itemLabel}` : recordName || `Edit ${itemLabel}`}
      subtitle={table?.label}
      isLoading={tables.isLoading || (!isNew && record.isLoading)}
      notFound={unavailable}
      notFoundMessage={notFoundMessage}
      isRefetching={tables.isRefetching || record.isRefetching}
      onRefresh={() => {
        void tables.refetch();
        if (!isNew) {
          void record.refetch();
        }
      }}
    >
      {table && !unavailable ? (
        // The form starts from the loaded values.
        <MasterForm
          key={record.data?.public_id ?? 'new'}
          table={table}
          record={record.data ?? null}
        />
      ) : null}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  switchLabel: { fontSize: 13, fontWeight: '500', color: '#475569', flex: 1 },
  geo: { gap: 6 },
});
