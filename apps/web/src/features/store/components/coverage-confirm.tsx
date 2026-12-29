/**
 * Asks before an ID card design takes classes over from another product. Each class prints
 * with one live design, so the server refuses an overlap (409) and lists it; the school
 * confirms here and the action is repeated with `replace` (the other product is unpublished,
 * its designs kept), or cancels and nothing changes.
 */
import { useState, type ReactNode } from 'react';
import {
  coverageConflictLines,
  idCardCoverageConflicts,
  type IdCardCoverageConflict,
} from '@educard/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface Pending {
  conflicts: IdCardCoverageConflict[];
  retry: () => void;
}

export function useCoverageConfirm(): {
  /** True when the error was an overlap: the dialog opens and `retry` runs on confirm. */
  handle: (error: unknown, retry: () => void) => boolean;
  dialog: ReactNode;
} {
  const [pending, setPending] = useState<Pending | null>(null);

  const handle = (error: unknown, retry: () => void) => {
    const conflicts = idCardCoverageConflicts(error);
    if (!conflicts) {
      return false;
    }
    setPending({ conflicts, retry });
    return true;
  };

  const dialog = (
    <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Replace the current ID card design?</AlertDialogTitle>
          <AlertDialogDescription>
            Each class prints with one design. These classes already print with another one:
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {coverageConflictLines(pending?.conflicts ?? []).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-muted-foreground text-sm">
          Replacing unpublishes that product. Its designs are kept, so you can switch back by
          publishing it again. Cancel to keep everything as it is.
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep current design</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              pending?.retry();
              setPending(null);
            }}
          >
            Replace
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { handle, dialog };
}
