/**
 * Shipment Tracking Screen - what a shipment QR shows: school, contents, status and
 * journey. EduCard shipment staff can also record the next checkpoint here.
 */

import { getErrorMessage, type ShipmentTracking } from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { parseISO } from 'date-fns';
import { ChevronLeft, PackageSearch } from 'lucide-react-native';
import { type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, LoadingState } from '@/components/common/ListStates';
import { useRecordShipmentEvent, useShipmentTracking } from '@/features/store';
import { ShipmentProgress } from '@/features/store/components/ShipmentProgress';
import { ShipmentUpdateForm } from '@/features/store/components/ShipmentUpdateForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

const PRIMARY = '#2563eb';

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : '';
}

/** A date-only value ("2026-12-05") as that calendar day, not UTC midnight shifted. */
function formatCalendarDate(value: string | null): string {
  return value ? parseISO(value).toLocaleDateString() : '';
}

function RecordUpdate({
  token,
  shipment,
}: Readonly<{
  token: string;
  shipment: ShipmentTracking;
}>) {
  const recordEvent = useRecordShipmentEvent(token);

  if (shipment.next_statuses.length === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Record an update</Text>
      <ShipmentUpdateForm
        nextStatuses={shipment.next_statuses}
        currentStatus={shipment.status}
        isPending={recordEvent.isPending}
        color={PRIMARY}
        onSubmit={(update, done) =>
          recordEvent.mutate(update, {
            onSuccess: () => {
              showToast('success', 'Shipment updated');
              done();
            },
            onError: error =>
              showToast(
                'error',
                getErrorMessage(error, 'Could not update this shipment'),
              ),
          })
        }
      />
    </View>
  );
}

/** Where the shipment is, what is in it and its journey so far. */
function ShipmentDetails({
  token,
  shipment,
  bottomInset,
}: Readonly<{
  token: string;
  shipment: ShipmentTracking;
  bottomInset: number;
}>) {
  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: bottomInset + 24 },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.summary}>
          <View style={styles.summaryText}>
            <Text style={styles.label}>School</Text>
            <Text style={styles.value}>{shipment.organization_name}</Text>
            <Text style={styles.label}>Order</Text>
            <Text style={styles.value}>{shipment.order_number}</Text>
            <Text style={styles.label}>Current location</Text>
            <Text style={styles.value}>
              {shipment.current_location || 'Not yet reported'}
            </Text>
            <Text style={styles.label}>
              {shipment.delivered_at ? 'Delivered' : 'Expected delivery'}
            </Text>
            <Text style={styles.value}>
              {(shipment.delivered_at
                ? formatDate(shipment.delivered_at)
                : formatCalendarDate(shipment.expected_delivery_date)) ||
                'To be confirmed'}
            </Text>
          </View>
          <View style={styles.qr}>
            <SvgXml xml={shipment.qr_svg} width={96} height={96} />
          </View>
        </View>
        <ShipmentProgress status={shipment.status} color={PRIMARY} />
      </View>

      {shipment.can_update && (
        <RecordUpdate token={token} shipment={shipment} />
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>In this package</Text>
        {shipment.items.map((item, index) => (
          <View key={`${item.product_name}-${index}`} style={styles.line}>
            <View style={styles.lineTop}>
              <Text style={styles.value}>{item.product_name}</Text>
              <Text style={styles.value}>× {item.quantity}</Text>
            </View>
            {item.details.length > 0 && (
              <Text style={styles.label}>
                {item.details
                  .map(detail => `${detail.label}: ${detail.value}`)
                  .join(' · ')}
              </Text>
            )}
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Journey</Text>
        {shipment.events.map((event, index) => (
          <View key={`${event.occurred_at}-${index}`} style={styles.eventRow}>
            <View
              style={[styles.eventDot, index === 0 && styles.eventDotLatest]}
            />
            <View style={styles.eventBody}>
              <Text style={styles.value}>
                {event.status_label}
                {event.location ? ` · ${event.location}` : ''}
              </Text>
              <Text style={styles.label}>
                {new Date(event.occurred_at).toLocaleString()}
                {event.recorded_by_name ? ` · ${event.recorded_by_name}` : ''}
              </Text>
              {event.note ? (
                <Text style={styles.note}>{event.note}</Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export default function ShipmentTrackingScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'ShipmentTracking'>>();
  const insets = useSafeAreaInsets();
  const { token } = route.params;

  const { data, isLoading, isError } = useShipmentTracking(token);
  const shipment = data?.data;

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color={PRIMARY} />;
  } else if (isError || !shipment) {
    content = (
      <EmptyState
        icon={<PackageSearch size={40} color="#9ca3af" />}
        message="Shipment not found"
        subMessage="The code may be wrong, or you are not assigned to it."
      />
    );
  } else {
    content = (
      <ShipmentDetails
        token={token}
        shipment={shipment}
        bottomInset={insets.bottom}
      />
    );
  }

  return (
    <View style={[layoutStyles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {shipment?.shipment_number ?? 'Shipment'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  headerSpacer: { width: 24 },
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  summary: { flexDirection: 'row', gap: 12 },
  summaryText: { flex: 1 },
  label: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  value: { fontSize: 14, fontWeight: '600', color: '#111827' },
  note: { fontSize: 13, color: '#374151', marginTop: 2 },
  qr: { backgroundColor: '#fff', padding: 2, borderRadius: 8 },
  line: { gap: 2 },
  lineTop: { flexDirection: 'row', justifyContent: 'space-between' },
  eventRow: { flexDirection: 'row', gap: 10 },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#d1d5db',
    marginTop: 4,
  },
  eventDotLatest: { backgroundColor: PRIMARY },
  eventBody: { flex: 1 },
});
