/**
 * One of the school's own ID card designs on its way through EduCard: artwork, progress,
 * EduCard's latest note, and Edit / Withdraw until the school approves the sample cards.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DESIGN_REQUEST_STAGE,
  formatDate,
  getErrorMessage,
  type IdCardDesignRequest,
} from '@educard/shared';
import { WarningConfirmationDialog } from '@/components/common/warning-confirmation-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useWithdrawIdCardRequest } from '../../hooks/use-store';
import { idCardRequestEditPath, idCardRequestPath } from '../../utils/store-format';
import { DesignRequestArtwork } from '../design-request-parts';
import { DesignRequestProgress, DesignRequestStageBadge } from '../design-request-progress';

const STAGE_HINT: Record<string, string> = {
  submitted: 'EduCard will check your artwork and notes.',
  accepted: 'EduCard accepted your artwork and will start the design soon.',
  in_design: 'EduCard is designing your cards.',
  school_review: 'Sample cards with your students are ready. Approve them or ask for changes.',
  changes_requested: 'EduCard is making the changes you asked for.',
  rejected: 'EduCard could not use this artwork. Edit the request with new artwork.',
};

export function DesignRequestCard({
  request,
  showProduct,
}: Readonly<{ request: IdCardDesignRequest; showProduct: boolean }>) {
  const [confirming, setConfirming] = useState(false);
  const withdraw = useWithdrawIdCardRequest();
  const reviewing = request.stage === DESIGN_REQUEST_STAGE.SCHOOL_REVIEW;

  const handleWithdraw = () =>
    withdraw.mutate(request.public_id, {
      onSuccess: () => {
        toast.success('Design request withdrawn');
        setConfirming(false);
      },
      onError: (error: unknown) => toast.error(getErrorMessage(error)),
    });

  return (
    <Card className="overflow-hidden">
      <DesignRequestArtwork request={request} />
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="leading-tight font-medium">{request.name}</p>
            <p className="text-muted-foreground text-xs">
              {request.scope_label} · {formatDate(request.submitted_at)}
            </p>
          </div>
          <DesignRequestStageBadge stage={request.stage} />
        </div>
        {showProduct && (
          <Badge variant="secondary" className="bg-sky-100 font-normal text-sky-800">
            {request.product_name || 'Any ID card product'}
          </Badge>
        )}
        <DesignRequestProgress steps={request.steps} stage={request.stage} />
        {STAGE_HINT[request.stage] && (
          <p className="text-muted-foreground text-xs">{STAGE_HINT[request.stage]}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={reviewing ? 'default' : 'outline'} asChild>
            <Link to={idCardRequestPath(request.public_id)}>
              {reviewing ? 'Review sample cards' : 'View'}
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
            </Link>
          </Button>
          {request.is_open && (
            <>
              <Button size="sm" variant="outline" asChild>
                <Link to={idCardRequestEditPath(request.public_id)}>
                  <Pencil className="mr-1 h-4 w-4" aria-hidden />
                  Edit
                </Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-rose-700 hover:text-rose-800"
                onClick={() => setConfirming(true)}
              >
                <Trash2 className="mr-1 h-4 w-4" aria-hidden />
                Withdraw
              </Button>
            </>
          )}
        </div>
      </CardContent>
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
    </Card>
  );
}
