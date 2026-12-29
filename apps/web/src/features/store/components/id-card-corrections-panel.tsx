/**
 * EduCard's change requests before it sends a class's ID cards: the students whose details
 * to fix. A request shows as one line (a class row on ID Card Approvals, a notice on the
 * order); its students open in a dialog, each with the details asked for (ticked once
 * filled in) and a Fix button that opens the student on the ID Card Review page.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, PenLine } from 'lucide-react';
import { formatDate, type IdCardCorrectionLine } from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { COMPANY_NAME, ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';

/** "14 students to fix", or "All fixed" once every asked detail is filled in. */
export function correctionSummary(line: IdCardCorrectionLine): string {
  if (line.open_count === 0) {
    return line.school_missing.length ? 'Student details fixed' : 'All fixed';
  }
  return `${line.open_count} student${line.open_count === 1 ? '' : 's'} to fix`;
}

export function SchoolDetailsMissing({ labels }: Readonly<{ labels: string[] }>) {
  if (labels.length === 0) {
    return null;
  }
  return (
    <p className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>
        Your school&apos;s own details are missing: {labels.join(', ')}.{' '}
        <Link to={ROUTES.STORE.SETUP} className="font-medium underline">
          Fill them in on the ID card product
        </Link>
      </span>
    </p>
  );
}

export function CorrectionStudentsDialog({
  line,
  onClose,
}: Readonly<{ line: IdCardCorrectionLine | null; onClose: () => void }>) {
  const navigate = useNavigate();
  return (
    <Dialog open={line !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        {line && (
          <>
            <DialogHeader>
              <DialogTitle>
                {line.class_name} · {correctionSummary(line)}
              </DialogTitle>
              <DialogDescription>
                {COMPANY_NAME} asked on {formatDate(line.sent_at)} (order {line.order_number}). The
                cards are filled in from the student profiles, so fixing a profile fixes the card.
              </DialogDescription>
            </DialogHeader>
            <SchoolDetailsMissing labels={line.school_missing} />
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
                  <tr>
                    <th className="px-3 py-2 font-medium">Roll No.</th>
                    <th className="px-3 py-2 font-medium">Student</th>
                    <th className="px-3 py-2 font-medium">Please fix</th>
                    <th className="px-3 py-2" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {line.students.map((student) => (
                    <tr key={student.public_id} className="align-top">
                      <td className="px-3 py-2 whitespace-nowrap">{student.roll_number || '—'}</td>
                      <td className="px-3 py-2 font-medium">{student.name}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {student.fields.map((field) => (
                            <span
                              key={field.field}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs',
                                field.done
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                              )}
                            >
                              {field.done && <CheckCircle2 className="h-3 w-3" aria-hidden />}
                              {field.label}
                              <span className="sr-only">
                                {field.done ? ': fixed' : ': still to fix'}
                              </span>
                            </span>
                          ))}
                        </div>
                        {student.note && (
                          <p className="text-muted-foreground mt-1 text-xs italic">
                            “{student.note}”
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant={student.done ? 'outline' : 'default'}
                          onClick={() => navigate(student.review_path)}
                        >
                          {student.done ? 'View' : 'Fix'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** One line per class on an order card; the dialog reads the class from the current lines. */
export function IdCardCorrectionNotices({ lines }: Readonly<{ lines: IdCardCorrectionLine[] }>) {
  const [openedClass, setOpenedClass] = useState<string | null>(null);
  const opened = lines.find((line) => line.class_public_id === openedClass) ?? null;
  if (lines.length === 0) {
    return null;
  }
  return (
    <div className="space-y-2">
      {lines.map((line) => (
        <div
          key={line.class_public_id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 dark:border-rose-900/50 dark:bg-rose-950/30"
        >
          <p className="flex items-center gap-2 text-sm">
            <PenLine className="h-4 w-4 shrink-0 text-rose-700" aria-hidden />
            <span>
              <span className="font-medium">Changes requested by {COMPANY_NAME}</span> ·{' '}
              {line.class_name} · {correctionSummary(line)}
              {line.school_missing.length > 0 && ' · school details missing'}
            </span>
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setOpenedClass(line.class_public_id)}
          >
            Fix details
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
          </Button>
        </div>
      ))}
      <CorrectionStudentsDialog line={opened} onClose={() => setOpenedClass(null)} />
    </div>
  );
}
