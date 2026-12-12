import { useApproveOrganization, useRejectOrganization } from '../../hooks';
import { ReasonDialog } from '../common';

export type OrganizationDecision = 'approve' | 'reject';

interface DecisionDialogProps {
  /** The school being decided on; null keeps the dialog closed. */
  organization: { public_id: string; name: string } | null;
  decision: OrganizationDecision;
  onClose: () => void;
}

/** Approve (optional note) or reject (reason required) a school registration. */
export function OrganizationDecisionDialog({
  organization,
  decision,
  onClose,
}: Readonly<DecisionDialogProps>) {
  const approve = useApproveOrganization();
  const reject = useRejectOrganization();
  const isApprove = decision === 'approve';
  const name = organization?.name ?? '';

  return (
    <ReasonDialog
      open={organization !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isApprove ? `Approve ${name}?` : `Reject ${name}?`}
      description={
        isApprove
          ? 'The school can log in and start using EduCard. Its admin is emailed.'
          : 'The school cannot log in. Its admin is emailed with your reason.'
      }
      confirmLabel={isApprove ? 'Approve' : 'Reject'}
      confirmVariant={isApprove ? 'success' : 'destructive'}
      reasonLabel={isApprove ? 'Note' : 'Reason for rejection'}
      placeholder={
        isApprove
          ? 'Verified documents over a call with the principal'
          : 'What the school needs to fix before registering again'
      }
      required={!isApprove}
      isPending={approve.isPending || reject.isPending}
      onConfirm={(reason) => {
        if (!organization) {
          return;
        }
        (isApprove ? approve : reject).mutate(
          { id: organization.public_id, reason },
          { onSuccess: onClose }
        );
      }}
    />
  );
}
