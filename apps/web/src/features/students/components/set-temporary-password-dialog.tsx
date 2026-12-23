/**
 * Student Password Dialog
 *
 * mode "new": for a student with no verified email or mobile number, who cannot reset with
 * Forgot password. Confirms, then gives the student a new random password and shows it.
 * mode "show": shows the student's current temporary password again without changing it.
 */

import { useEffect, useState } from 'react';
import { Copy, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ErrorMessages, SuccessMessages } from '@/constants';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { fetchStudentTemporaryPassword, setStudentTemporaryPassword } from '../api/students-api';
import type { StudentTemporaryPassword } from '../types';

export interface PasswordDialogStudent {
  public_id: string;
  class_id: string;
  full_name: string;
}

interface SetTemporaryPasswordDialogProps {
  student: PasswordDialogStudent | null;
  onOpenChange: (open: boolean) => void;
  mode?: 'new' | 'show';
  /** Called after a new password is set, e.g. to refresh a status list. */
  onIssued?: () => void;
}

function Credentials({ issued }: Readonly<{ issued: StudentTemporaryPassword }>) {
  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(issued.temporary_password);
      toast.success('Password copied.');
    } catch {
      toast.error('Could not copy. Please note the password down.');
    }
  };

  return (
    <div className="bg-muted space-y-2 rounded-lg p-4 font-mono text-sm">
      <div>
        <span className="text-muted-foreground">Username: </span>
        {issued.username}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>
          <span className="text-muted-foreground">Password: </span>
          <span className="text-base font-semibold">{issued.temporary_password}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={copyPassword} className="gap-1">
          <Copy className="h-4 w-4" />
          Copy
        </Button>
      </div>
    </div>
  );
}

export function SetTemporaryPasswordDialog({
  student,
  onOpenChange,
  mode = 'new',
  onIssued,
}: Readonly<SetTemporaryPasswordDialogProps>) {
  const open = !!student;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issued, setIssued] = useState<StudentTemporaryPassword | null>(null);
  const [showError, setShowError] = useState('');

  useEffect(() => {
    if (!student) {
      setIssued(null);
      setShowError('');
      return;
    }
    if (mode !== 'show') {
      return;
    }
    let active = true;
    setIsSubmitting(true);
    fetchStudentTemporaryPassword(student.class_id, student.public_id)
      .then((result) => active && setIssued(result))
      .catch(
        (error: unknown) =>
          active &&
          setShowError(getErrorMessage(error, ErrorMessages.STUDENT.SHOW_TEMP_PASSWORD_FAILED))
      )
      .finally(() => active && setIsSubmitting(false));
    return () => {
      active = false;
    };
  }, [student, mode]);

  const handleSubmit = async () => {
    if (!student) {
      return;
    }
    setIsSubmitting(true);
    try {
      setIssued(await setStudentTemporaryPassword(student.class_id, student.public_id));
      toast.success(SuccessMessages.STUDENT.TEMP_PASSWORD_SET);
      onIssued?.();
    } catch (error) {
      toast.error(getErrorMessage(error, ErrorMessages.STUDENT.SET_TEMP_PASSWORD_FAILED));
    } finally {
      setIsSubmitting(false);
    }
  };

  let description = `${student?.full_name} has no verified email or mobile number, so they cannot reset the password themselves. Give them a new random password?`;
  if (mode === 'show') {
    description = `Current temporary password for ${student?.full_name}. Nothing is changed.`;
  } else if (issued) {
    description = `New login details for ${student?.full_name}. They must change the password at first login.`;
  }

  let body = (
    <Alert>
      <AlertDescription className="text-xs">
        Their current password stops working and they are signed out on every device.
      </AlertDescription>
    </Alert>
  );
  if (issued) {
    body = (
      <div className="space-y-3">
        <Credentials issued={issued} />
        <Alert>
          <AlertDescription className="text-xs">
            You can see it again on the Class Passwords page until the student changes it.
          </AlertDescription>
        </Alert>
      </div>
    );
  } else if (mode === 'show') {
    body = showError ? (
      <Alert variant="destructive">
        <AlertDescription className="text-sm">{showError}</AlertDescription>
      </Alert>
    ) : (
      <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading…
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === 'show' ? 'Temporary Password' : 'Set Temporary Password'}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {body}

        <DialogFooter>
          {issued || mode === 'show' ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Set New Password
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
