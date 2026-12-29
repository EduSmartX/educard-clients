/**
 * The school's own details ID cards print (principal's signature, school code, …), per
 * design: each design has its own fields, shown under the design's name. With `productId`
 * (the product's setup screen, in "Details EduCard needs") just that product's designs,
 * needed to publish it; without, any approved design's (Organization settings). Hidden
 * when none.
 */
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardFieldsByDesign,
  idCardValueFilled,
  type IdCardFieldValue,
  type IdCardValueEntry,
} from '@educard/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SubmitButton } from '@/components/common';
import { ErrorState } from '@/components/common/ListStates';
import { showToast } from '@/utils/toast';

import {
  useRefreshStore,
  useSaveSchoolCardValue,
  useSchoolCardFields,
} from '../hooks/use-id-card-fields';
import { IdCardFieldInput } from './IdCardFieldInput';
import { storeStyles as s } from './store-styles';

export function SchoolCardDetails({
  productId,
}: Readonly<{ productId?: string }>) {
  const query = useSchoolCardFields('organization', productId);
  const fields = query.data;
  const saveValue = useSaveSchoolCardValue();
  const refresh = useRefreshStore();
  const [entries, setEntries] = useState<Record<string, IdCardValueEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // A failed load says so (with Retry); only a loaded, empty list hides the section.
  if (query.isError && !fields) {
    return (
      <View style={productId ? undefined : styles.wrap}>
        <ErrorState
          message="Could not load the card details"
          onRetry={() => void query.refetch()}
        />
      </View>
    );
  }
  if (!fields?.length) {
    return null;
  }

  const byId = (field: IdCardFieldValue) => field.public_id;
  const changed = changedIdCardEntries(fields, entries, byId);
  const missing = fields.filter(
    field =>
      field.is_required && !idCardValueFilled(field, entries[field.public_id]),
  );
  const groups = idCardFieldsByDesign(fields);

  const save = async () => {
    setSaving(true);
    const failed: Record<string, string> = {};
    for (const field of fields) {
      const entry = changed[field.public_id];
      if (!entry) {
        continue;
      }
      try {
        await saveValue.mutateAsync({ publicId: field.public_id, entry });
      } catch (error) {
        failed[field.public_id] = getErrorMessage(error);
      }
    }
    void refresh();
    setSaving(false);
    setErrors(failed);
    setEntries(current =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) => key in failed),
      ),
    );
    showToast(
      Object.keys(failed).length ? 'error' : 'success',
      Object.keys(failed).length
        ? 'Some details could not be saved.'
        : 'Card details saved.',
    );
  };

  return (
    <View style={productId ? undefined : styles.wrap}>
      {!productId && (
        <Text style={styles.section}>Details printed on every card</Text>
      )}
      <Text style={[s.hint, styles.intro]}>
        {productId
          ? "This product's ID card design prints these on every student's card. Fill in the ones marked * to publish."
          : 'What your ID card designs print on every student’s card. ID cards cannot be sent for approval or printed until the ones marked * are filled in.'}
      </Text>
      <View style={s.card}>
        {groups.map(group => (
          <View key={group.design}>
            {groups.length > 1 && (
              <Text style={styles.design}>{group.name}</Text>
            )}
            {group.fields.map(field => (
              <IdCardFieldInput
                key={field.public_id}
                field={field}
                entry={entries[field.public_id]}
                error={errors[field.public_id]}
                disabled={saving}
                onChange={entry => {
                  setEntries(current => ({
                    ...current,
                    [field.public_id]: entry,
                  }));
                  setErrors(({ [field.public_id]: _fixed, ...rest }) => rest);
                }}
              />
            ))}
          </View>
        ))}
        <Text style={[s.hint, styles.intro]}>
          {missing.length
            ? `Still needed: ${missing
                .map(field =>
                  groups.length > 1
                    ? `${field.label} (${field.design_name})`
                    : field.label,
                )
                .join(', ')}`
            : 'All details are filled in.'}
        </Text>
        <SubmitButton
          label="Save details"
          onPress={() => void save()}
          isLoading={saving}
          disabled={saving || Object.keys(changed).length === 0}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12 },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  intro: { marginBottom: 10 },
  design: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
});
