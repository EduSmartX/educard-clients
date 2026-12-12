import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { ButtonProps } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ConsoleButton as Button,
  ConsoleLabel as Label,
  ConsoleTextarea as Textarea,
} from '../console/form-controls';

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: ButtonProps['variant'];
  reasonLabel?: string;
  placeholder?: string;
  /** Require a non-empty reason before confirming. */
  required?: boolean;
  isPending?: boolean;
  onConfirm: (reason: string) => void;
}

/** Confirm an action with a written reason (approve, reject, cancel, ...). */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  confirmVariant = 'default',
  reasonLabel = 'Reason',
  placeholder,
  required = false,
  isPending = false,
  onConfirm,
}: Readonly<ReasonDialogProps>) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open]);

  const trimmed = reason.trim();
  const blocked = isPending || (required && !trimmed);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reason-dialog-text">
            {reasonLabel}
            {required ? ' *' : ' (optional)'}
          </Label>
          <Textarea
            id="reason-dialog-text"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={placeholder}
            rows={4}
            maxLength={1000}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant={confirmVariant} onClick={() => onConfirm(trimmed)} disabled={blocked}>
            {isPending && <Loader2 className="animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
