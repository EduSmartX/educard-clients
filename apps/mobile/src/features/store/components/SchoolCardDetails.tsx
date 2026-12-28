/**
 * The school's own details that every ID card prints (principal's signature, school
 * code, …), in Store setup. Cards cannot be sent for approval or printed while a
 * required one is empty. Hidden when the school's design needs none.
 */
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardValueFilled,
  type IdCardValueEntry,
} from '@educard/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SubmitButton } from '@/components/common';
import { showToast } from '@/utils/toast';

import {
  useSaveSchoolCardValue,
  useSchoolCardFields,
} from '../hooks/use-id-card-fields';
import { IdCardFieldInput } from './IdCardFieldInput';
import { storeStyles as s } from './store-styles';

export function SchoolCardDetails() {
  const { data: fields } = useSchoolCardFields('organization');
  const saveValue = useSaveSchoolCardValue();
  const [entries, setEntries] = useState<Record<string, IdCardValueEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (!fields?.length) {
    return null;
  }

  const changed = changedIdCardEntries(fields, entries);
  const missing = fields.filter(
    field => field.is_required && !idCardValueFilled(field, entries[field.key]),
  );

  const save = async () => {
    setSaving(true);
    const failed: Record<string, string> = {};
    for (const field of fields) {
      const entry = changed[field.key];
      if (!entry) {
        continue;
      }
      try {
        await saveValue.mutateAsync({ publicId: field.public_id, entry });
      } catch (error) {
        failed[field.key] = getErrorMessage(error);
      }
    }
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
    <View style={styles.wrap}>
      <Text style={styles.section}>Details printed on every card</Text>
      <Text style={[s.hint, styles.intro]}>
        The same on every student&apos;s card. ID cards cannot be sent for
        approval or printed until the ones marked * are filled in.
      </Text>
      <View style={s.card}>
        {fields.map(field => (
          <IdCardFieldInput
            key={field.public_id}
            field={field}
            entry={entries[field.key]}
            error={errors[field.key]}
            disabled={saving}
            onChange={entry =>
              setEntries(current => ({ ...current, [field.key]: entry }))
            }
          />
        ))}
        <Text style={[s.hint, styles.intro]}>
          {missing.length
            ? `Still needed: ${missing.map(field => field.label).join(', ')}`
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
});
