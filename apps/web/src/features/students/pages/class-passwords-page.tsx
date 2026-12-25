/**
 * Class Passwords (admin and class teachers).
 *
 * Pick a class and see every student's password status: a school-issued temporary password
 * (can be shown again), one the student set, or one that can no longer be read. From here the
 * school shows or replaces one student's password, downloads the class's passwords as Excel
 * (with printable slips) without changing them, or resets the class.
 *
 * The class lives in the URL (?class=…), so a refresh opens the same class.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, KeyRound, Loader2, RotateCcw, Users } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common';
import { WarningConfirmationDialog } from '@/components/common/warning-confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ErrorMessages, QueryKeys, SuccessMessages, USER_ROLES } from '@/constants';
import { useAuth } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { useCriticalOperation } from '@/providers/critical-operation-provider';
import type { Class } from '@/features/classes/types';
import {
  downloadClassCredentials,
  fetchClassPasswordStatus,
  resetClassPasswords,
  type ClassCredentialsFile,
} from '../api/students-api';
import {
  SetTemporaryPasswordDialog,
  type PasswordDialogStudent,
} from '../components/set-temporary-password-dialog';
import { useManagedClasses } from '../hooks/use-managed-classes';
import type { StudentPasswordStatus, StudentPasswordStatusRow } from '../types';

const STATUS_BADGES: Record<
  StudentPasswordStatus,
  { label: string; variant: 'warning' | 'success' | 'destructive' }
> = {
  temporary: { label: 'Temporary password', variant: 'warning' },
  set_by_student: { label: 'Set by student', variant: 'success' },
  not_available: { label: 'Not available', variant: 'destructive' },
};

function classLabel(cls: Class): string {
  if (cls.display_name) {
    return cls.display_name;
  }
  return cls.class_master?.name ? `${cls.class_master.name} - ${cls.name}` : cls.name;
}

function saveFile({ blob, filename }: ClassCredentialsFile) {
  const url = globalThis.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  globalThis.URL.revokeObjectURL(url);
}

/** Blob downloads carry their JSON error inside the blob. */
async function blobErrorMessage(error: unknown, fallback: string): Promise<string> {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob && data.type.includes('json')) {
    try {
      const parsed = JSON.parse(await data.text()) as { message?: string };
      if (parsed.message) {
        return parsed.message;
      }
    } catch {
      // Fall through to the fallback below.
    }
  }
  return getErrorMessage(error, fallback);
}

function NoClassesCard({ isTeacher }: Readonly<{ isTeacher: boolean }>) {
  return (
    <Card>
      <CardContent className="text-muted-foreground flex items-center gap-3 py-10 text-sm">
        <Users className="h-5 w-5 shrink-0" aria-hidden />
        {isTeacher
          ? 'You are not the class teacher of any class. Only the school admin and class teachers can manage student passwords.'
          : 'There are no classes yet. Create a class and add students first.'}
      </CardContent>
    </Card>
  );
}

function StatusCounts({ students }: Readonly<{ students: StudentPasswordStatusRow[] }>) {
  const counts = { temporary: 0, set_by_student: 0, not_available: 0 };
  for (const student of students) {
    counts[student.status] += 1;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {(Object.keys(STATUS_BADGES) as StudentPasswordStatus[]).map((status) => (
        <Card key={status}>
          <CardContent className="flex items-center justify-between py-4">
            <Badge variant={STATUS_BADGES[status].variant}>{STATUS_BADGES[status].label}</Badge>
            <span className="text-2xl font-semibold tabular-nums">{counts[status]}</span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StudentRow({
  student,
  onShow,
  onNew,
}: Readonly<{
  student: StudentPasswordStatusRow;
  onShow: () => void;
  onNew: () => void;
}>) {
  const badge = STATUS_BADGES[student.status];
  return (
    <TableRow>
      <TableCell className="tabular-nums">{student.roll_number || '—'}</TableCell>
      <TableCell className="font-medium">{student.full_name}</TableCell>
      <TableCell className="font-mono text-xs">{student.username}</TableCell>
      <TableCell>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badge.variant}>{badge.label}</Badge>
          {student.can_self_reset_password && (
            <Badge variant="info" title="Verified email or mobile number">
              Can use Forgot password
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-2">
          {student.status === 'temporary' && (
            <Button variant="outline" size="sm" className="gap-1" onClick={onShow}>
              <Eye className="h-4 w-4" />
              Show
            </Button>
          )}
          {!student.can_self_reset_password && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-amber-700 hover:bg-amber-50"
              onClick={onNew}
            >
              <KeyRound className="h-4 w-4" />
              New password
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function ClassPasswordsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { beginCriticalOperation, endCriticalOperation } = useCriticalOperation();
  const [running, setRunning] = useState<'download' | 'reset' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dialog, setDialog] = useState<{
    student: PasswordDialogStudent;
    mode: 'new' | 'show';
  } | null>(null);

  const { data: classes = [], isLoading: classesLoading } = useManagedClasses();
  const classId = searchParams.get('class') ?? '';

  // Open the first class when none is chosen.
  useEffect(() => {
    if (!classId && classes.length > 0) {
      setSearchParams({ class: classes[0].public_id }, { replace: true });
    }
  }, [classId, classes, setSearchParams]);

  const {
    data: status,
    isLoading: statusLoading,
    isError: statusError,
    error,
  } = useQuery({
    queryKey: QueryKeys.STUDENTS.PASSWORD_STATUS(classId),
    queryFn: () => fetchClassPasswordStatus(classId),
    enabled: !!classId,
  });

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: QueryKeys.STUDENTS.PASSWORD_STATUS(classId) });
  }, [classId, queryClient]);

  const classOptions = useMemo(
    () => classes.map((cls) => ({ value: cls.public_id, label: classLabel(cls) })),
    [classes]
  );

  const students = status?.students ?? [];
  const resettable = students.filter((student) => student.status !== 'set_by_student').length;

  const run = async (kind: 'download' | 'reset') => {
    setRunning(kind);
    beginCriticalOperation({
      title: kind === 'reset' ? 'Resetting class passwords' : 'Downloading class passwords',
      description: 'Please keep this page open until the file finishes downloading.',
    });
    try {
      if (kind === 'reset') {
        saveFile(await resetClassPasswords(classId));
        toast.success(SuccessMessages.STUDENT.PASSWORDS_RESET);
        refresh();
      } else {
        saveFile(await downloadClassCredentials(classId));
        toast.success(SuccessMessages.STUDENT.PASSWORDS_DOWNLOADED);
      }
    } catch (err) {
      const fallback =
        kind === 'reset'
          ? ErrorMessages.STUDENT.RESET_PASSWORDS_FAILED
          : ErrorMessages.STUDENT.DOWNLOAD_PASSWORDS_FAILED;
      toast.error(await blobErrorMessage(err, fallback));
    } finally {
      setRunning(null);
      setConfirmReset(false);
      endCriticalOperation();
    }
  };

  const openDialog = (student: StudentPasswordStatusRow, mode: 'new' | 'show') =>
    setDialog({
      student: { public_id: student.public_id, class_id: classId, full_name: student.full_name },
      mode,
    });

  const isTeacher = user?.role === USER_ROLES.TEACHER;
  const noClasses = !classesLoading && classes.length === 0;
  const busy = running !== null;

  let content = (
    <div className="space-y-2 p-4">
      {[0, 1, 2, 3].map((row) => (
        <Skeleton key={row} className="h-10 w-full" />
      ))}
    </div>
  );
  if (statusError) {
    content = (
      <p className="text-destructive p-6 text-sm">
        {getErrorMessage(error, ErrorMessages.STUDENT.PASSWORD_STATUS_FAILED)}
      </p>
    );
  } else if (!statusLoading && students.length === 0) {
    content = <p className="text-muted-foreground p-6 text-sm">This class has no students.</p>;
  } else if (!statusLoading) {
    content = (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">Roll</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Password</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((student) => (
            <StudentRow
              key={student.public_id}
              student={student}
              onShow={() => openDialog(student, 'show')}
              onNew={() => openDialog(student, 'new')}
            />
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Passwords"
        description="Each student gets their own random temporary password and must change it at first login. Share it on paper or by message; students with a verified email or mobile number can also use Forgot password."
        icon={KeyRound}
      />

      {noClasses ? (
        <NoClassesCard isTeacher={isTeacher} />
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-4 py-4 md:flex-row md:items-end md:justify-between">
              <div className="w-full space-y-1.5 md:max-w-sm">
                <Label>Class</Label>
                <SearchableSelect
                  options={classOptions}
                  value={classId}
                  onValueChange={(value) => setSearchParams({ class: value }, { replace: true })}
                  placeholder={classesLoading ? 'Loading classes…' : 'Select a class'}
                  searchPlaceholder="Search classes…"
                  disabled={classesLoading || busy}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => setConfirmReset(true)}
                  disabled={!classId || busy || resettable === 0}
                  title={resettable === 0 ? 'Every student has set their own password.' : undefined}
                >
                  {running === 'reset' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}
                  Reset passwords
                </Button>
                <Button
                  variant="brand"
                  className="gap-2"
                  onClick={() => void run('download')}
                  disabled={!classId || busy || students.length === 0}
                >
                  {running === 'download' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download Excel
                </Button>
              </div>
            </CardContent>
          </Card>

          {students.length > 0 && <StatusCounts students={students} />}

          <Card>
            <CardContent className="p-0">{content}</CardContent>
          </Card>

          <p className="text-muted-foreground text-xs">
            Download Excel gives the current passwords again and changes nothing; it has a Slips
            sheet to print and hand out. The file contains passwords: share it only with the
            students and their parents. Showing a password is recorded.
          </p>
        </>
      )}

      <WarningConfirmationDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        onConfirm={() => void run('reset')}
        isLoading={running === 'reset'}
        title="Reset class passwords?"
        description={`${resettable} student(s) in ${status?.class_name ?? 'this class'} who have not set their own password get a new one, and the passwords you shared before stop working. You will need to share the new file. Students who set their own password are not affected.`}
        confirmButtonText="Reset & Download"
        cancelButtonText="Cancel"
      />

      <SetTemporaryPasswordDialog
        student={dialog?.student ?? null}
        mode={dialog?.mode}
        onOpenChange={(open) => !open && setDialog(null)}
        onIssued={refresh}
      />
    </div>
  );
}
