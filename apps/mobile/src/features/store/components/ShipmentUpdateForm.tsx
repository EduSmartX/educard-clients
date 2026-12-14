/**
 * Record a shipment's next checkpoint: the new status, where it is now and a note
 * (and, on the platform order desk, the expected delivery date).
 * Used on a scanned shipment (shipment staff) and on the platform order desk.
 */

import { SHIPMENT_LOCATION_REQUIRED_STATUSES } from '@educard/shared';
import { format } from 'date-fns';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/common';
import { FormDatePicker } from '@/components/forms';

export interface ShipmentUpdate<S extends string> {
  status: S;
  location: string;
  note: string;
  /** "YYYY-MM-DD"; only sent when picked. */
  expected_delivery_date?: string;
}

interface ShipmentUpdateFormProps<S extends string> {
  nextStatuses: readonly { value: S; label: string }[];
  /** Picking the current status again records a checkpoint. */
  currentStatus: string;
  isPending: boolean;
  /** Call `done` once saved to clear the form. */
  onSubmit: (update: ShipmentUpdate<S>, done: () => void) => void;
  color: string;
  /** Also ask for the expected delivery date (EduCard admins). */
  withExpectedDate?: boolean;
}

export function ShipmentUpdateForm<S extends string>({
  nextStatuses,
  currentStatus,
  isPending,
  onSubmit,
  color,
  withExpectedDate = false,
}: Readonly<ShipmentUpdateFormProps<S>>) {
  const [status, setStatus] = useState<S | null>(null);
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [expected, setExpected] = useState('');

  if (nextStatuses.length === 0) {
    return null;
  }

  // Only a status still offered counts (a refresh may have dropped the picked one).
  const selectedStatus = nextStatuses.some(option => option.value === status)
    ? status
    : null;
  const needsLocation =
    selectedStatus !== null &&
    SHIPMENT_LOCATION_REQUIRED_STATUSES.includes(selectedStatus);
  const canSubmit =
    selectedStatus !== null && (!needsLocation || location.trim().length > 0);

  const reset = () => {
    setStatus(null);
    setLocation('');
    setNote('');
    setExpected('');
  };

  return (
    <View style={styles.form}>
      <View style={styles.optionRow}>
        {nextStatuses.map(option => {
          const active = selectedStatus === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.option,
                active && { borderColor: color, backgroundColor: `${color}14` },
              ]}
              // Locked while saving, so what was sent is what the form shows.
              disabled={isPending}
              onPress={() => setStatus(option.value)}
            >
              <Text
                style={[
                  styles.optionText,
                  active && styles.optionTextActive,
                  active && { color },
                ]}
              >
                {option.value === currentStatus
                  ? `${option.label} (checkpoint)`
                  : option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TextInput
        style={styles.input}
        placeholder={
          needsLocation ? 'Current location (required)' : 'Current location'
        }
        maxLength={200}
        value={location}
        onChangeText={setLocation}
        editable={!isPending}
      />
      <TextInput
        style={[styles.input, styles.inputMultiline]}
        placeholder="Note (optional)"
        maxLength={500}
        multiline
        value={note}
        onChangeText={setNote}
        editable={!isPending}
      />
      {withExpectedDate ? (
        <FormDatePicker
          label="Expected delivery"
          value={expected}
          onChange={setExpected}
          placeholder="Not changed"
          minDate={format(new Date(), 'yyyy-MM-dd')}
          disabled={isPending}
        />
      ) : null}
      <SubmitButton
        label="Save update"
        onPress={() =>
          selectedStatus !== null &&
          onSubmit(
            {
              status: selectedStatus,
              location: location.trim(),
              note: note.trim(),
              ...(expected ? { expected_delivery_date: expected } : {}),
            },
            reset,
          )
        }
        isLoading={isPending}
        disabled={!canSubmit}
        color={color}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  optionText: { fontSize: 13, color: '#374151' },
  optionTextActive: { fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  inputMultiline: { minHeight: 64, textAlignVertical: 'top' },
});
