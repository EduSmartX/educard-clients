import { Save, CheckCircle2, Loader2, ShieldCheck, Upload, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WarningConfirmationDialog } from '@/components/common';
import { cn } from '@/lib/utils';
import type { MarksOverviewActions } from '../hooks/use-marks-overview-actions';
import { getMarksStatusHeadline, MARKS_STATUS_TONE } from '../utils/marks-overview-stats';

interface MarksOverviewFooterProps {
  actions: MarksOverviewActions;
  canEditAny: boolean;
  canManagePublish: boolean;
  isMarksLocked: boolean;
  completionPercent: number;
  hasUnpublishedCompleted: boolean;
  hasPublishedCompleted: boolean;
}

/** Status line with Save / Publish / Unpublish buttons and the publish confirmations. */
export function MarksOverviewFooter({
  actions,
  canEditAny,
  canManagePublish,
  isMarksLocked,
  completionPercent,
  hasUnpublishedCompleted,
  hasPublishedCompleted,
}: Readonly<MarksOverviewFooterProps>) {
  const statusTone = isMarksLocked ? MARKS_STATUS_TONE.locked : MARKS_STATUS_TONE.open;
  const { isBusy } = actions;

  return (
    <>
      {canEditAny && (
        <div
          className={cn(
            'flex items-center justify-between rounded-lg border-2 border-dashed p-4',
            statusTone.container
          )}
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className={cn('h-5 w-5', statusTone.icon)} />
            <div>
              <p className={cn('font-medium', statusTone.headline)}>
                {getMarksStatusHeadline(isMarksLocked, completionPercent)}
              </p>
              <p className={cn('text-sm', statusTone.detail)}>{statusTone.detailText}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {canManagePublish && hasUnpublishedCompleted && !isMarksLocked && (
              <Button
                variant="success"
                onClick={() => actions.setShowPublishConfirm(true)}
                disabled={isBusy || completionPercent < 100 || isMarksLocked}
                className="gap-2"
              >
                {actions.isPublishingOnly ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Publish
              </Button>
            )}
            {canManagePublish && !hasUnpublishedCompleted && hasPublishedCompleted && (
              <Button
                variant="outline"
                onClick={() => actions.setShowUnpublishConfirm(true)}
                disabled={isBusy}
                className="gap-2 border-amber-200 text-amber-700 hover:bg-amber-50"
              >
                {actions.isUnpublishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Undo2 className="h-4 w-4" />
                )}
                Unpublish
              </Button>
            )}
            <Button
              variant="outline"
              onClick={actions.handleSave}
              disabled={isBusy || isMarksLocked}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {actions.isSaving ? 'Saving...' : 'Save'}
            </Button>
            {!isMarksLocked && (
              <Button
                variant="success"
                onClick={actions.handleSaveAndPublish}
                disabled={isBusy || completionPercent < 100}
                className="gap-2"
              >
                {actions.isPublishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Save &amp; Publish
              </Button>
            )}
          </div>
        </div>
      )}

      {canManagePublish && (
        <WarningConfirmationDialog
          open={actions.showPublishConfirm}
          onOpenChange={actions.setShowPublishConfirm}
          onConfirm={actions.handlePublishOnly}
          title="Publish Completed Subjects"
          description={`Publish marks for all completed subjects in this session/class without saving again.`}
          warningText="After publishing, marks become locked until unpublished."
          confirmButtonText="Publish"
          cancelButtonText="Cancel"
          isLoading={actions.isPublishingOnly}
        />
      )}

      {canManagePublish && (
        <WarningConfirmationDialog
          open={actions.showUnpublishConfirm}
          onOpenChange={actions.setShowUnpublishConfirm}
          onConfirm={actions.handleUnpublish}
          title="Unpublish Completed Subjects"
          description="Unpublish marks for all currently published completed subjects in this class."
          warningText="This will re-enable editing for those subjects."
          confirmButtonText="Unpublish"
          cancelButtonText="Cancel"
          isLoading={actions.isUnpublishing}
        />
      )}
    </>
  );
}
