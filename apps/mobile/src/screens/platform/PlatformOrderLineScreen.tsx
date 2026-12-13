/**
 * One class's ID cards on an order (opened from the order's items): check each
 * student's card, send the proof for the school's approval, then print. EduCard admins
 * and agents (for their schools) do the checks and proofs; printing is admins'.
 */

import { useRoute, type RouteProp } from '@react-navigation/native';
import { XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  PillBadge,
  PlatformDetailScreen,
  useOrderLine,
  usePlatformRole,
} from '@/features/platform';
import {
  LineApprovalStep,
  LineCheckStep,
  LinePrintStep,
} from '@/features/platform/components/IdCardLineSteps';
import {
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import type { SharedStackParamList } from '@/navigation/types';

const STEPS = ['check', 'approval', 'print'] as const;
type Step = (typeof STEPS)[number];

export default function PlatformOrderLineScreen() {
  const { orderId, itemId } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformOrderLine'>>().params;
  const { isAdmin, isAgent } = usePlatformRole();
  const canWorkCards = isAdmin || isAgent;
  const {
    data: line,
    isLoading,
    isRefetching,
    refetch,
  } = useOrderLine(orderId, itemId);
  const [step, setStep] = useState<Step>('check');

  const subtitle = line
    ? [
        line.order.organization_name,
        line.design && `Design: ${line.design}`,
        `${line.counts.students} students`,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return (
    <PlatformDetailScreen
      title={line?.class_name || 'ID cards'}
      subtitle={subtitle}
      isLoading={isLoading}
      notFound={!line}
      notFoundMessage="ID card line not found"
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {line ? (
        <>
          {line.class_teacher ? (
            <Text style={platformStyles.meta}>
              Class teacher: {line.class_teacher}
            </Text>
          ) : null}
          {line.cancelled ? (
            <View style={styles.cancelled}>
              <XCircle size={16} color="#be123c" />
              <Text style={styles.cancelledText}>
                This order is cancelled: nothing for this class will be printed.
              </Text>
            </View>
          ) : null}

          <View style={styles.steps}>
            {line.steps.map((entry, index) => {
              const active = entry.key === step;
              return (
                <TouchableOpacity
                  key={entry.key}
                  style={[styles.step, active && styles.stepActive]}
                  onPress={() =>
                    STEPS.includes(entry.key as Step) &&
                    setStep(entry.key as Step)
                  }
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[styles.stepTitle, active && styles.stepTitleActive]}
                  >
                    {index + 1}. {entry.label}
                  </Text>
                  <PillBadge label={entry.badge} pill={entry.badge_style} />
                </TouchableOpacity>
              );
            })}
          </View>

          {step === 'check' ? (
            <LineCheckStep
              orderId={orderId}
              line={line}
              canAct={canWorkCards}
            />
          ) : null}
          {step === 'approval' ? (
            <LineApprovalStep
              orderId={orderId}
              line={line}
              canAct={canWorkCards}
            />
          ) : null}
          {step === 'print' ? (
            <LinePrintStep orderId={orderId} line={line} canAct={isAdmin} />
          ) : null}
        </>
      ) : null}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  cancelled: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
    borderRadius: 10,
    padding: 10,
  },
  cancelledText: { flex: 1, fontSize: 12, color: '#be123c' },
  steps: { flexDirection: 'row', gap: 8 },
  step: {
    flex: 1,
    gap: 6,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  stepActive: { borderColor: PLATFORM_PRIMARY, backgroundColor: '#f5f3ff' },
  stepTitle: { fontSize: 12, fontWeight: '700', color: '#334155' },
  stepTitleActive: { color: PLATFORM_PRIMARY },
});
