import { useState } from 'react';
import { BellRing, CheckCircle2, Clock, FileText, Send, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { API_ENDPOINTS, getErrorMessage, type PlatformLineDetail } from '@educard/shared';
import { openPdf } from '../../api';
import {
  ConsoleButton as Button,
  ConsoleTextarea as Textarea,
  SectionCard,
  ToneBadge,
} from '../console';
import { useLineAction } from '../../hooks';
import { formatDateTime } from '../../utils/platform-format';

const DECISION_ICONS = {
  approved: <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />,
  changes_requested: <XCircle className="h-4 w-4 text-rose-600" aria-hidden />,
} as const;

interface LineApprovalStepProps {
  orderId: string;
  line: PlatformLineDetail;
  canAct: boolean;
}

/** Step 2: send the proof PDF to the school and follow each approver's answer. */
export function LineApprovalStep({ orderId, line, canAct }: Readonly<LineApprovalStepProps>) {
  const [notes, setNotes] = useState('');
  const action = useLineAction(orderId, line.item_id);
  const { approval, proof } = line;
  const editable = canAct && line.is_open && !line.cancelled;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <SectionCard
          title={proof ? `Proof v${proof.version}` : 'No proof sent yet'}
          description={approval.approval_rule}
          icon={FileText}
          tone="teal"
          action={
            <Button
              variant="outline"
              onClick={() =>
                openPdf(API_ENDPOINTS.PLATFORM.STORE.LINE_PROOF_PDF(orderId, line.item_id)).catch(
                  (error: unknown) => toast.error(getErrorMessage(error, 'Could not open the PDF'))
                )
              }
            >
              <FileText aria-hidden /> Open PDF
            </Button>
          }
        >
          {approval.decisions.length ? (
            <ul className="divide-y divide-slate-100">
              {approval.decisions.map((row) => (
                <li key={row.role} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {DECISION_ICONS[row.decision as keyof typeof DECISION_ICONS] ?? (
                      <Clock className="h-4 w-4 text-slate-400" aria-hidden />
                    )}
                    <span className="font-medium text-slate-900">{row.role_label}</span>
                    {row.required_person && (
                      <span className="text-slate-500">({row.required_person})</span>
                    )}
                    {row.not_needed && <ToneBadge>Not needed</ToneBadge>}
                    {row.decided_by && (
                      <span className="text-3xs text-slate-500">
                        {row.decided_by} · {formatDateTime(row.decided_at)}
                      </span>
                    )}
                  </div>
                  {row.comment && <p className="pl-6 text-xs text-slate-600">“{row.comment}”</p>}
                  {row.flagged.length > 0 && (
                    <ul className="pl-6 text-xs text-rose-700">
                      {row.flagged.map((flag) => (
                        <li key={flag.name}>
                          {flag.name}
                          {flag.note ? `: ${flag.note}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              Will be sent to: {approval.approvers.join(', ') || 'the school admins'}
            </p>
          )}
        </SectionCard>

        {editable && (
          <SectionCard title={approval.send_label} icon={Send}>
            <Textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Message for the approvers (optional)"
              aria-label="Message for the approvers"
            />
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {approval.can_remind && (
                <Button
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => action.mutate({ action: 'send_reminder' })}
                >
                  <BellRing aria-hidden /> Remind approvers
                </Button>
              )}
              <Button
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({ action: 'send_proof', notes }, { onSuccess: () => setNotes('') })
                }
              >
                <Send aria-hidden /> {approval.send_label}
              </Button>
            </div>
            {approval.last_reminder && (
              <p className="text-3xs mt-2 text-slate-500">
                Last reminder {formatDateTime(approval.last_reminder.at)} by{' '}
                {approval.last_reminder.by}
              </p>
            )}
          </SectionCard>
        )}
      </div>

      <SectionCard title="History" icon={Clock} tone="slate">
        {approval.history.length ? (
          <ol className="space-y-3">
            {approval.history.map((entry) => (
              <li key={entry.version} className="text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">v{entry.version}</span>
                  <ToneBadge tone="violet">{entry.status_label}</ToneBadge>
                </div>
                <p className="text-3xs text-slate-500">Sent {formatDateTime(entry.sent_at)}</p>
                {entry.notes && <p className="text-2xs text-slate-600">{entry.notes}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-slate-500">No proofs sent.</p>
        )}
      </SectionCard>
    </div>
  );
}
