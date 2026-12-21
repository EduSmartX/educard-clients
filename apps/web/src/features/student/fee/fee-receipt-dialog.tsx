/**
 * One payment's receipt on the parent's Fees page: the day it was paid, the amount, how it
 * was paid and its reference, the fee it went to and when the school recorded it.
 */
import { ReceiptText } from 'lucide-react';
import {
  FEE_RECEIPT_TEXT,
  feeReceiptRows,
  formatReceiptAmount,
  isRefundPayment,
  type StudentFeePayment,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface FeeReceiptDialogProps {
  /** The payment to show; null closes the dialog. */
  payment: StudentFeePayment | null;
  onClose: () => void;
}

export function FeeReceiptDialog({ payment, onClose }: Readonly<FeeReceiptDialogProps>) {
  const refund = payment ? isRefundPayment(payment) : false;
  return (
    <Dialog open={!!payment} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-emerald-600" aria-hidden />
            {FEE_RECEIPT_TEXT.TITLE}
          </DialogTitle>
          {payment && (
            <DialogDescription
              className={cn('text-2xl font-bold', refund ? 'text-sky-700' : 'text-emerald-700')}
            >
              {formatReceiptAmount(payment.amount)}
            </DialogDescription>
          )}
        </DialogHeader>
        {payment && (
          <dl className="divide-y rounded-lg border text-sm">
            {feeReceiptRows(payment).map((row) => (
              <div key={row.label} className="flex justify-between gap-4 px-3 py-2">
                <dt className="text-gray-500">{row.label}</dt>
                <dd className="text-right font-medium break-words text-gray-900">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {FEE_RECEIPT_TEXT.CLOSE}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
