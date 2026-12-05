import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Flag,
  MinusCircle,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getErrorMessage,
  type CardOrientation,
  type IdCardProofDetail,
  type ProofDecisionRow,
  type ProofStudent,
} from '@educard/shared';
import { InfoPoints, PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { COMPANY_NAME, ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import { CardSidesCarousel } from '../components/card-sides-carousel';
import { ProofStatusBadge } from '../components/proof-status-badge';
import { useDecideProof, useProofDetail } from '../hooks/use-store';
import { formatDate } from '../utils/store-format';

/** Cards are rendered on demand, so show the class in pages instead of all at once. */
const PAGE_SIZE = 12;

type Decision = 'approved' | 'changes_requested';

function plural(count: number, suffix = 's'): string {
  return count === 1 ? '' : suffix;
}

/** Icon, colour and text for one approver's row. */
function decisionView(row: ProofDecisionRow): { Icon: LucideIcon; tone: string; text: string } {
  if (row.decision === '') {
    return row.not_needed
      ? { Icon: MinusCircle, tone: 'text-slate-400', text: 'Not needed: already approved' }
      : { Icon: Circle, tone: 'text-slate-400', text: 'Waiting' };
  }
  const by = `by ${row.decided_by} · ${formatDate(row.decided_at)}`;
  return row.decision === 'approved'
    ? { Icon: CheckCircle2, tone: 'text-emerald-600', text: `Approved ${by}` }
    : { Icon: XCircle, tone: 'text-rose-600', text: `Asked for changes ${by}` };
}

function DecisionRowView({ row }: Readonly<{ row: ProofDecisionRow }>) {
  const { Icon, tone, text } = decisionView(row);
  return (
    <li className="flex items-start gap-2 text-sm">
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone)} aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">
          {row.role_label}
          {row.required_person && ` (${row.required_person})`}
        </p>
        <p className="text-muted-foreground">{text}</p>
        {row.comment && <p className="mt-1 italic">“{row.comment}”</p>}
      </div>
    </li>
  );
}

function ProofStatusCard({
  proof,
  approvedBy,
}: Readonly<{ proof: IdCardProofDetail; approvedBy: string | undefined }>) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          Status
          <ProofStatusBadge
            status={proof.status}
            label={proof.status_label}
            cancelled={proof.order_status === 'cancelled'}
          />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {proof.status === 'approved' && (
          <p className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            Approved{approvedBy ? ` by ${approvedBy}` : ''}. {COMPANY_NAME} will print and ship
            these cards.
          </p>
        )}
        {proof.status === 'changes_requested' && (
          <p className="flex items-center gap-2 rounded-md bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden />
            Changes requested. {COMPANY_NAME} will fix them and send a new version.
          </p>
        )}
        <InfoPoints
          items={[
            <>
              Sent by {COMPANY_NAME} on <strong>{formatDate(proof.sent_at)}</strong> (version{' '}
              {proof.version}).
            </>,
            <>
              Check every student’s card, <strong>front and back</strong> (use the arrows on each
              card).
            </>,
            'Details come from your student records: fix a wrong name or a missing photo in the student’s profile.',
            proof.approval_rule_text,
            proof.can_decide &&
              proof.status === 'sent' &&
              'Everything right? Approve. Otherwise flag the cards that need fixing.',
          ]}
        />
        {proof.notes && (
          <p className="bg-muted rounded-md px-3 py-2 text-sm">
            <strong>Note from {COMPANY_NAME}:</strong> {proof.notes}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function IncompleteNotice({
  incomplete,
  studentCount,
  onlyIncomplete,
  onToggle,
}: Readonly<{
  incomplete: number;
  studentCount: number;
  onlyIncomplete: boolean;
  onToggle: () => void;
}>) {
  if (incomplete === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        Every card has all the details its design prints.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
      <p className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          <strong>
            {incomplete} of {studentCount} card{plural(studentCount)}
          </strong>{' '}
          {incomplete === 1 ? 'is' : 'are'} missing details from the student profile (they would
          print without them). Fix the profiles, or flag those cards.
        </span>
      </p>
      <Button size="sm" variant="outline" onClick={onToggle}>
        {onlyIncomplete ? 'Show all cards' : 'Show only incomplete'}
      </Button>
    </div>
  );
}

function StudentProofCard({
  student,
  orientation,
  canDecide,
  isFlagged,
  note,
  noteOpen,
  onToggleFlag,
  onOpenNote,
  onNoteChange,
}: Readonly<{
  student: ProofStudent;
  orientation: CardOrientation;
  canDecide: boolean;
  isFlagged: boolean;
  /** The flag's note ('' when none or not flagged). */
  note: string;
  noteOpen: boolean;
  onToggleFlag: () => void;
  onOpenNote: () => void;
  onNoteChange: (note: string) => void;
}>) {
  const missing = student.missing_fields ?? [];
  return (
    <Card className={cn(missing.length > 0 && 'border-amber-300', isFlagged && 'border-rose-300')}>
      <CardContent className="space-y-2 p-3">
        <CardSidesCarousel
          frontPath={student.front_preview_url}
          backPath={student.back_preview_url}
          orientation={orientation}
          alt={`${student.name} ID card`}
        />
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium">{student.name}</p>
            {student.roll_number && (
              <p className="text-muted-foreground text-xs">Roll {student.roll_number}</p>
            )}
          </div>
          {canDecide && (
            <Button
              type="button"
              size="sm"
              variant={isFlagged ? 'destructive' : 'outline'}
              onClick={onToggleFlag}
            >
              <Flag className="mr-1 h-3.5 w-3.5" aria-hidden />
              {isFlagged ? 'Flagged' : 'Flag'}
            </Button>
          )}
        </div>
        {missing.length > 0 && (
          <p className="flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              <span className="font-medium">Missing:</span>{' '}
              {missing.map((item) => item.label).join(', ')}
            </span>
          </p>
        )}
        {isFlagged && noteOpen && (
          <Input
            autoFocus
            placeholder="What is wrong with this card?"
            maxLength={300}
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
          />
        )}
        {isFlagged && !noteOpen && note && (
          <button
            type="button"
            className="text-left text-xs text-rose-700 underline-offset-2 hover:underline"
            onClick={onOpenNote}
          >
            {note}
          </button>
        )}
      </CardContent>
    </Card>
  );
}

/** The line above the decision buttons: flags, the user's own answer, or what to approve. */
function decisionSummary(
  proof: IdCardProofDetail,
  flaggedCount: number,
  approvedBy: string | undefined
): string {
  if (flaggedCount > 0) {
    return `${flaggedCount} card${plural(flaggedCount)} flagged for changes`;
  }
  if (proof.my_decision === 'approved') {
    return 'You approved these cards. You can still ask for changes until printing starts.';
  }
  if (proof.status === 'approved') {
    return `Approved by ${approvedBy || 'the school'}. Your approval is not needed.`;
  }
  return `${proof.student_count} card${plural(proof.student_count)} to approve`;
}

function DecisionBar({
  proof,
  flaggedCount,
  approvedBy,
  comment,
  onCommentChange,
  asking,
  onAskingChange,
  isPending,
  onSubmit,
}: Readonly<{
  proof: IdCardProofDetail;
  flaggedCount: number;
  approvedBy: string | undefined;
  comment: string;
  onCommentChange: (comment: string) => void;
  asking: boolean;
  onAskingChange: (asking: boolean) => void;
  isPending: boolean;
  onSubmit: (decision: Decision) => void;
}>) {
  const isApproved = proof.status === 'approved';
  return (
    <div className="bg-background sticky bottom-0 z-20 -mx-1 space-y-3 rounded-xl border p-4 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]">
      {asking && (
        <Textarea
          autoFocus
          rows={2}
          maxLength={1000}
          placeholder="Say what needs to change (you can also flag individual students above)"
          value={comment}
          onChange={(event) => onCommentChange(event.target.value)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium">{decisionSummary(proof, flaggedCount, approvedBy)}</p>
        <div className="flex gap-2">
          {asking ? (
            <>
              <Button variant="outline" onClick={() => onAskingChange(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={isPending}
                onClick={() => onSubmit('changes_requested')}
              >
                Send change request
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => onAskingChange(true)}>
                Request changes
              </Button>
              {isApproved ? (
                <Button variant="success" disabled className="disabled:opacity-100">
                  <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden />
                  Approved
                </Button>
              ) : (
                <Button
                  disabled={isPending || flaggedCount > 0}
                  title={flaggedCount > 0 ? 'Remove the flags to approve' : undefined}
                  onClick={() => onSubmit('approved')}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden />
                  Approve all {proof.student_count} cards
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** What the user answered before, and why they can no longer answer (when they cannot). */
function DecisionNotes({ proof }: Readonly<{ proof: IdCardProofDetail }>) {
  const iApproved = proof.my_decision === 'approved';
  return (
    <>
      {proof.my_decision && !(proof.can_decide && iApproved) && (
        <p className="text-muted-foreground text-sm">
          You {iApproved ? 'approved' : 'asked for changes to'} this proof.
          {proof.can_decide && ' You can look again and change your answer until printing starts.'}
        </p>
      )}
      {!proof.can_decide && proof.my_role && proof.status !== 'superseded' && (
        <p className="text-muted-foreground text-sm">
          {proof.order_status === 'cancelled'
            ? 'This order was cancelled.'
            : `The order is ${proof.order_status_label.toLowerCase()}, so the approval can no longer be changed here. Please call ${COMPANY_NAME}.`}
        </p>
      )}
    </>
  );
}

export default function StoreProofReviewPage() {
  const navigate = useNavigate();
  const { proofId = '' } = useParams<{ proofId: string }>();
  const { data, isLoading, isError } = useProofDetail(proofId);
  const decide = useDecideProof(proofId);

  const [visible, setVisible] = useState(PAGE_SIZE);
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [asking, setAsking] = useState(false);
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);

  const proof: IdCardProofDetail | undefined = data?.data;
  const goBack = () => navigate(ROUTES.STORE.PROOFS);

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (isError || !proof) {
    return (
      <div className="space-y-4">
        <PageHeader title="ID card approval" description="This proof could not be opened" />
        <Button variant="outline" onClick={goBack}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
          Back to approvals
        </Button>
      </div>
    );
  }

  const flagged = Object.keys(flags);
  // Approved (by this user, or by the other approver when one approval is enough).
  const approvedBy = proof.decisions.find((row) => row.decision === 'approved')?.decided_by;
  const listed = onlyIncomplete
    ? proof.students.filter((student) => student.missing_fields?.length)
    : proof.students;
  const shown = listed.slice(0, visible);

  const toggleFlag = (studentId: string) => {
    setFlags((current) => {
      const next = { ...current };
      if (studentId in next) {
        delete next[studentId];
      } else {
        next[studentId] = '';
      }
      return next;
    });
    setOpenNote(studentId);
  };

  const submit = (decision: Decision) => {
    decide.mutate(
      {
        decision,
        // Like the flagged students, the comment belongs to a change request only: an
        // approval must not carry a draft the approver typed and then decided against.
        comment: decision === 'changes_requested' ? comment.trim() : '',
        flagged_students:
          decision === 'changes_requested'
            ? flagged.map((student) => ({ student, note: flags[student].trim() }))
            : [],
      },
      {
        onSuccess: (response) => {
          toast.success(response.message);
          setAsking(false);
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${proof.product_name} · ${proof.class_name}`}
        description={`Order ${proof.order_number} · ${proof.student_count} students · version ${proof.version}`}
        icon={ClipboardCheck}
        actions={[{ label: 'All approvals', onClick: goBack, variant: 'outline', icon: ArrowLeft }]}
      />

      <div className="grid gap-4 md:grid-cols-[1fr_20rem]">
        <ProofStatusCard proof={proof} approvedBy={approvedBy} />

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {proof.approval_rule === 'any' ? 'Approval needed (any one)' : 'Approvals needed'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {proof.decisions.map((row) => (
                <DecisionRowView key={row.role} row={row} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <IncompleteNotice
        incomplete={proof.incomplete_count ?? 0}
        studentCount={proof.student_count}
        onlyIncomplete={onlyIncomplete}
        onToggle={() => {
          setOnlyIncomplete((value) => !value);
          setVisible(PAGE_SIZE);
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((student) => (
          <StudentProofCard
            key={student.public_id}
            student={student}
            orientation={proof.orientation}
            canDecide={proof.can_decide}
            isFlagged={student.public_id in flags}
            note={flags[student.public_id] ?? ''}
            noteOpen={openNote === student.public_id}
            onToggleFlag={() => toggleFlag(student.public_id)}
            onOpenNote={() => setOpenNote(student.public_id)}
            onNoteChange={(note) =>
              setFlags((current) => ({ ...current, [student.public_id]: note }))
            }
          />
        ))}
      </div>

      {visible < listed.length && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setVisible((count) => count + PAGE_SIZE)}>
            Show more ({listed.length - visible} left)
          </Button>
        </div>
      )}

      {proof.can_decide && (
        <DecisionBar
          proof={proof}
          flaggedCount={flagged.length}
          approvedBy={approvedBy}
          comment={comment}
          onCommentChange={setComment}
          asking={asking}
          onAskingChange={setAsking}
          isPending={decide.isPending}
          onSubmit={submit}
        />
      )}
      <DecisionNotes proof={proof} />
    </div>
  );
}
