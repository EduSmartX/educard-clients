/**
 * One of the school's own ID card designs: where it is, EduCard's latest note, the
 * sample cards made with the school's students (approve them, or ask for changes), the
 * artwork and notes sent, and every step so far. Email links land here.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MessageSquareWarning, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DESIGN_REQUEST_STAGE,
  formatDate,
  getErrorMessage,
  isRefusedRequestError,
  type IdCardDesignRequestDetail,
} from '@educard/shared';
import { LoadErrorNotice } from '@/components/common';
import { WarningConfirmationDialog } from '@/components/common/warning-confirmation-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { useCoverageConfirm } from '../components/coverage-confirm';
import {
  DesignNotes,
  DesignRequestArtwork,
  DesignRequestHistory,
  DesignRequestSamples,
  NoteDialog,
} from '../components/design-request-parts';
import {
  DesignRequestProgress,
  DesignRequestStageBadge,
} from '../components/design-request-progress';
import {
  useDecideIdCardRequest,
  useIdCardRequest,
  useWithdrawIdCardRequest,
} from '../hooks/use-store';
import { idCardRequestEditPath } from '../utils/store-format';

const BACK_TO_SETUP = `${ROUTES.STORE.SETUP}?tab=templates`;

function ReviewPanel({ request }: Readonly<{ request: IdCardDesignRequestDetail }>) {
  const decide = useDecideIdCardRequest();
  const coverage = useCoverageConfirm();
  const [asking, setAsking] = useState(false);

  const approve = (replace = false) =>
    decide.mutate(
      { publicId: request.public_id, approve: true, replace },
      {
        onSuccess: () => toast.success('Design approved. You can now order ID cards with it.'),
        onError: (error: unknown) => {
          if (!coverage.handle(error, () => approve(true))) {
            toast.error(getErrorMessage(error));
          }
        },
      }
    );
  const askForChanges = (note: string) =>
    decide.mutate(
      { publicId: request.public_id, approve: false, note },
      {
        onSuccess: () => {
          toast.success('Your changes were sent to EduCard.');
          setAsking(false);
        },
        onError: (error: unknown) => toast.error(getErrorMessage(error)),
      }
    );

  return (
    <Card className="border-amber-200 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Check your sample cards</CardTitle>
        <p className="text-muted-foreground text-sm">
          These are made with your own students&apos; details. Approve them to start ordering, or
          tell EduCard what to change.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <DesignRequestSamples request={request} />
        <div className="flex flex-wrap gap-2">
          {coverage.dialog}
          <Button onClick={() => approve()} disabled={decide.isPending}>
            <CheckCircle2 className="mr-1 h-4 w-4" aria-hidden />
            Approve design
          </Button>
          <Button variant="outline" onClick={() => setAsking(true)} disabled={decide.isPending}>
            <MessageSquareWarning className="mr-1 h-4 w-4" aria-hidden />
            Request changes
          </Button>
        </div>
      </CardContent>
      {asking && (
        <NoteDialog
          title="What should change?"
          description="EduCard will update the design and send you new sample cards."
          confirmLabel="Send to EduCard"
          placeholder="e.g. Make the logo bigger and move the blood group under the photo."
          required
          isPending={decide.isPending}
          onConfirm={askForChanges}
          onClose={() => setAsking(false)}
        />
      )}
    </Card>
  );
}

export default function StoreIdCardRequestPage() {
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch, isFetching } = useIdCardRequest(requestId);
  const withdraw = useWithdrawIdCardRequest();
  const [confirming, setConfirming] = useState(false);
  const request = data?.data;

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  // Only a refused or missing request is "not found"; a failed load offers to try again,
  // and a failed refresh keeps showing what was loaded.
  if (!request && isError && !isRefusedRequestError(error)) {
    return (
      <LoadErrorNotice
        what="this design request"
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }
  if (!request) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        This design request was not found.{' '}
        <Link className="underline" to={BACK_TO_SETUP}>
          Back to ID card templates
        </Link>
      </p>
    );
  }

  const reviewing = request.school_actions.length > 0;
  const ready = request.stage === DESIGN_REQUEST_STAGE.READY;
  const latest = request.latest_note;

  const handleWithdraw = () =>
    withdraw.mutate(request.public_id, {
      onSuccess: () => {
        toast.success('Design request withdrawn');
        navigate(BACK_TO_SETUP);
      },
      onError: (error: unknown) => toast.error(getErrorMessage(error)),
    });

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link to={BACK_TO_SETUP}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to ID card templates
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{request.name}</h1>
              <DesignRequestStageBadge stage={request.stage} />
            </div>
            <p className="text-muted-foreground text-sm">
              {request.scope_label}
              {request.product_name ? ` · ${request.product_name}` : ''} · Sent{' '}
              {formatDate(request.submitted_at)}
              {request.submitted_by_name ? ` by ${request.submitted_by_name}` : ''}
            </p>
          </div>
          {request.is_open && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link to={idCardRequestEditPath(request.public_id)}>
                  <Pencil className="mr-1 h-4 w-4" aria-hidden />
                  Edit
                </Link>
              </Button>
              <Button
                variant="ghost"
                className="text-rose-700 hover:text-rose-800"
                onClick={() => setConfirming(true)}
              >
                <Trash2 className="mr-1 h-4 w-4" aria-hidden />
                Withdraw
              </Button>
            </div>
          )}
        </div>
        <DesignRequestProgress
          steps={request.steps}
          stage={request.stage}
          className="max-w-3xl pt-2"
        />
      </div>

      {latest && !ready && (
        <div className="max-w-3xl rounded-lg border bg-violet-50/60 px-4 py-3 text-sm dark:bg-violet-950/30">
          <p className="font-medium">
            {latest.by_educard ? 'Note from EduCard' : 'Your last note'} · {latest.action_label}
          </p>
          <p className="mt-1 whitespace-pre-line">{latest.note}</p>
        </div>
      )}

      {ready && (
        <p className="flex max-w-3xl items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          You approved this design. ID cards for {request.scope_label.toLowerCase()} are printed
          with it.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {reviewing && <ReviewPanel request={request} />}
          {!reviewing && request.samples.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Sample cards</CardTitle>
              </CardHeader>
              <CardContent>
                <DesignRequestSamples request={request} />
              </CardContent>
            </Card>
          )}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Artwork you sent</CardTitle>
            </CardHeader>
            <DesignRequestArtwork request={request} />
          </Card>
          <DesignNotes notes={request.notes} />
        </div>
        <Card className="lg:self-start">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">History</CardTitle>
          </CardHeader>
          <CardContent>
            <DesignRequestHistory history={request.history} />
          </CardContent>
        </Card>
      </div>

      <WarningConfirmationDialog
        open={confirming}
        onOpenChange={setConfirming}
        onConfirm={handleWithdraw}
        isLoading={withdraw.isPending}
        title="Withdraw this design?"
        description={`EduCard stops working on “${request.name}” and the artwork is removed. You can send a new design at any time.`}
        confirmButtonText="Withdraw"
        cancelButtonText="Keep it"
      />
    </div>
  );
}
