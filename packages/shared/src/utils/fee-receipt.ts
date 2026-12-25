/**
 * What a fee receipt shows, as label / value rows, for the parent's Fees screen on web and
 * mobile: the day it was paid, the amount, how it was paid and its reference, the fee it
 * went to and when the school recorded it. Empty details are left out.
 */
import { DateFormats } from "../constants/date-formats";
import {
  FEE_RECEIPT_TEXT,
  PaymentModeLabels,
  TransactionType,
  TransactionTypePlainLabels,
} from "../constants/fee-constants";
import type { StudentFeePayment } from "../types/fee";
import { formatDate } from "./date-format";
import { formatDateTime } from "./platform-format";

/** Receipts show paise too, e.g. ₹2,500.50. */
const RECEIPT_AMOUNT_FORMAT = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export interface FeeReceiptRow {
  label: string;
  value: string;
}

/** "₹2,500" / "₹2,500.50": the exact amount, for a receipt. */
export function formatReceiptAmount(amount: number | string): string {
  const value = Number(amount);
  return RECEIPT_AMOUNT_FORMAT.format(Number.isFinite(value) ? value : 0);
}

/** "UPI", "Cash" (the raw value when the mode is unknown). */
export function paymentModeLabel(mode: string): string {
  return PaymentModeLabels[mode as keyof typeof PaymentModeLabels] ?? mode;
}

/** "Payment" or "Refund". */
export function transactionTypeLabel(type: string): string {
  return (
    TransactionTypePlainLabels[
      type as keyof typeof TransactionTypePlainLabels
    ] ?? type
  );
}

export function isRefundPayment(
  payment: Pick<StudentFeePayment, "transaction_type">,
) {
  return payment.transaction_type === TransactionType.DEBIT;
}

function cardLabel(payment: StudentFeePayment): string {
  if (!payment.card_last_four) {
    return "";
  }
  const masked = `${FEE_RECEIPT_TEXT.CARD_MASK}${payment.card_last_four}`;
  return payment.card_type ? `${payment.card_type} ${masked}` : masked;
}

/**
 * The receipt's rows, in reading order. The payment date includes the weekday
 * ("Thursday, 05 March 2026") so parents can match it to their records.
 */
export function feeReceiptRows(payment: StudentFeePayment): FeeReceiptRow[] {
  const rows: FeeReceiptRow[] = [
    {
      label: FEE_RECEIPT_TEXT.RECEIPT_NUMBER,
      value: payment.receipt_number ?? "",
    },
    {
      label: isRefundPayment(payment)
        ? FEE_RECEIPT_TEXT.REFUNDED_ON
        : FEE_RECEIPT_TEXT.PAID_ON,
      value: formatDate(payment.payment_date, DateFormats.FULL),
    },
    {
      label: FEE_RECEIPT_TEXT.AMOUNT,
      value: formatReceiptAmount(payment.amount),
    },
    {
      label: FEE_RECEIPT_TEXT.TYPE,
      value: transactionTypeLabel(payment.transaction_type),
    },
    {
      label: FEE_RECEIPT_TEXT.MODE,
      value: paymentModeLabel(payment.payment_mode),
    },
    { label: FEE_RECEIPT_TEXT.UTR_NUMBER, value: payment.utr_number ?? "" },
    {
      label: FEE_RECEIPT_TEXT.TRANSACTION_ID,
      value: payment.transaction_id ?? "",
    },
    {
      label: FEE_RECEIPT_TEXT.CHEQUE_NUMBER,
      value: payment.cheque_number ?? "",
    },
    {
      label: FEE_RECEIPT_TEXT.CHEQUE_DATE,
      value: formatDate(payment.cheque_date),
    },
    { label: FEE_RECEIPT_TEXT.BANK, value: payment.bank_name ?? "" },
    { label: FEE_RECEIPT_TEXT.CARD, value: cardLabel(payment) },
    { label: FEE_RECEIPT_TEXT.UPI_ID, value: payment.upi_id ?? "" },
    { label: FEE_RECEIPT_TEXT.FEE, value: payment.fee_structure_name ?? "" },
    { label: FEE_RECEIPT_TEXT.REMARKS, value: payment.remarks },
    {
      label: FEE_RECEIPT_TEXT.RECORDED_ON,
      value: payment.created_at ? formatDateTime(payment.created_at) : "",
    },
  ];
  return rows.filter((row) => row.value.trim() !== "");
}
