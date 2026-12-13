/**
 * Record a shipment's next checkpoint: the new status, where it is now and a note.
 * Used on a scanned shipment (shipment staff) and on the platform order desk.
 */

import { SHIPMENT_LOCATION_REQUIRED_STATUSES } from '@educard/shared';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/common';

export interface ShipmentUpdate<S extends string> {
  status: S;
  location: string;
  note: string;
}

interface ShipmentUpdateFormProps<S extends string> {
  nextStatuses: readonly { value: S; label: string }[];
  /** Picking the current status again records a checkpoint. */
  currentStatus: string;
  isPending: boolean;
  /** Call `done` once saved to clear the form. */
  onSubmit: (update: ShipmentUpdate<S>, done: () => void) => void;
  color: string;
}

export function ShipmentUpdateForm<S extends string>({
  nextStatuses,
  currentStatus,
  isPending,
  onSubmit,
  color,
}: Readonly<ShipmentUpdateFormProps<S>>) {
  const [status, setStatus] = useState<S | null>(null);
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');

  if (nextStatuses.length === 0) {
    return null;
  }

  const needsLocation =
    status !== null && SHIPMENT_LOCATION_REQUIRED_STATUSES.includes(status);
  const canSubmit =
    status !== null && (!needsLocation || location.trim().length > 0);

  const reset = () => {
    setStatus(null);
    setLocation('');
    setNote('');
  };

  return (
    <View style={styles.form}>
      <View style={styles.optionRow}>
        {nextStatuses.map(option => {
          const active = status === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.option,
                active && { borderColor: color, backgroundColor: `${color}14` },
              ]}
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
      />
      <TextInput
        style={[styles.input, styles.inputMultiline]}
        placeholder="Note (optional)"
        maxLength={500}
        multiline
        value={note}
        onChangeText={setNote}
      />
      <SubmitButton
        label="Save update"
        onPress={() =>
          status &&
          onSubmit(
            { status, location: location.trim(), note: note.trim() },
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
