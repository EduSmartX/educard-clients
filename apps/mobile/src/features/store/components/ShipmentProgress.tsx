/**
 * Numbered progress steps. ShipmentProgress shows a shipment's journey (Packed -> ... ->
 * Delivered) or a cancelled note, for the tracking screen and the scanned-QR screen; the
 * order detail screen lists an order's steps with StepProgress.
 */

import {
  SHIPMENT_PROGRESS_STEPS,
  SHIPMENT_STATUS,
  SHIPMENT_STATUS_LABELS,
  type ShipmentStatus,
} from '@educard/shared';
import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

interface StepProgressProps {
  labels: string[];
  /** Index of the step reached; every step up to it is done (-1: none). */
  currentIndex: number;
  /** Colour of the steps already reached. */
  color?: string;
  /** One row across the screen (default), or a column for longer step lists. */
  vertical?: boolean;
}

export function StepProgress({
  labels,
  currentIndex,
  color = '#7c3aed',
  vertical = false,
}: Readonly<StepProgressProps>) {
  return (
    <View style={vertical ? styles.progressVertical : styles.progress}>
      {labels.map((label, index) => {
        const done = index <= currentIndex;
        return (
          <View key={label} style={vertical ? styles.stepRow : styles.step}>
            <View
              style={[
                styles.stepDot,
                done && { backgroundColor: color, borderColor: color },
              ]}
            >
              {done ? (
                <Check size={12} color="#fff" />
              ) : (
                <Text style={styles.stepIndex}>{index + 1}</Text>
              )}
            </View>
            <Text
              style={[
                styles.stepLabel,
                vertical && styles.stepLabelVertical,
                done && styles.stepLabelDone,
              ]}
              numberOfLines={2}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

interface ShipmentProgressProps {
  status: ShipmentStatus;
  /** Colour of the steps already reached. */
  color?: string;
}

export function ShipmentProgress({
  status,
  color = '#7c3aed',
}: Readonly<ShipmentProgressProps>) {
  if (status === SHIPMENT_STATUS.CANCELLED) {
    return <Text style={styles.cancelled}>This shipment was cancelled</Text>;
  }
  return (
    <StepProgress
      labels={SHIPMENT_PROGRESS_STEPS.map(step => SHIPMENT_STATUS_LABELS[step])}
      currentIndex={SHIPMENT_PROGRESS_STEPS.indexOf(
        status as (typeof SHIPMENT_PROGRESS_STEPS)[number],
      )}
      color={color}
    />
  );
}

const styles = StyleSheet.create({
  cancelled: { color: '#ef4444', fontWeight: '600' },
  progress: { flexDirection: 'row', justifyContent: 'space-between' },
  progressVertical: { gap: 10 },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndex: { fontSize: 11, color: '#6b7280' },
  stepLabel: { fontSize: 11, color: '#6b7280', textAlign: 'center' },
  stepLabelVertical: { fontSize: 14, textAlign: 'left', flex: 1 },
  stepLabelDone: { color: '#111827', fontWeight: '600' },
});
