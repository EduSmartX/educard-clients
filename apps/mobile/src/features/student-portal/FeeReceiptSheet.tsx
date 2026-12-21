/**
 * One payment's receipt on the parent's Fees screen, as a bottom sheet: the day it was
 * paid, the amount, how it was paid and its reference, the fee it went to and when the
 * school recorded it. Same rows as the web receipt (feeReceiptRows).
 */
import {
  FEE_RECEIPT_TEXT,
  feeReceiptRows,
  formatReceiptAmount,
  isRefundPayment,
  type StudentFeePayment,
} from '@educard/shared';
import { ReceiptText, X } from 'lucide-react-native';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

interface FeeReceiptSheetProps {
  /** The payment to show; null hides the sheet. */
  payment: StudentFeePayment | null;
  onClose: () => void;
}

export function FeeReceiptSheet({
  payment,
  onClose,
}: Readonly<FeeReceiptSheetProps>) {
  const insets = useSafeAreaInsets();
  const refund = payment ? isRefundPayment(payment) : false;

  return (
    <Modal
      visible={!!payment}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={[styles.backdrop, { minHeight: insets.top + 48 }]}
          onPress={onClose}
          accessibilityLabel={FEE_RECEIPT_TEXT.CLOSE}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <ReceiptText size={20} color={colors.success[500]} />
              <Text style={styles.title}>{FEE_RECEIPT_TEXT.TITLE}</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={12}
              accessibilityLabel={FEE_RECEIPT_TEXT.CLOSE}
            >
              <X size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          {payment ? (
            <ScrollView contentContainerStyle={styles.body}>
              <Text style={[styles.amount, refund && styles.amountRefund]}>
                {formatReceiptAmount(payment.amount)}
              </Text>
              <View style={styles.table}>
                {feeReceiptRows(payment).map((row, index) => (
                  <View
                    key={row.label}
                    style={[styles.row, index > 0 && styles.rowDivider]}
                  >
                    <Text style={styles.label}>{row.label}</Text>
                    <Text style={styles.value} selectable>
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  backdrop: { flexGrow: 1 },
  sheet: {
    maxHeight: '88%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  body: { padding: 16 },
  amount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#047857',
    marginBottom: 16,
  },
  amountRefund: { color: '#0369a1' },
  table: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  label: { fontSize: 14, color: '#6b7280' },
  value: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});
