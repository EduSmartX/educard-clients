import { FEEDBACK_STATUS } from '@educard/shared';
import { StatusPill, ToneBadge, type Tone } from '../console';
import { humanize } from '../../utils/platform-format';

/** Ticket status colours, the same everywhere a ticket appears. */
export const TICKET_STATUS_TONES: Record<string, Tone> = {
  [FEEDBACK_STATUS.OPEN]: 'rose',
  [FEEDBACK_STATUS.IN_PROGRESS]: 'amber',
  [FEEDBACK_STATUS.RESOLVED]: 'emerald',
  [FEEDBACK_STATUS.CLOSED]: 'slate',
};

const TYPE_TONES: Record<string, Tone> = {
  complaint: 'rose',
  improvement: 'blue',
  suggestion: 'violet',
};

export function TicketStatusPill({ status, label }: Readonly<{ status: string; label?: string }>) {
  return (
    <StatusPill tone={TICKET_STATUS_TONES[status] ?? 'slate'}>
      {label ?? humanize(status)}
    </StatusPill>
  );
}

export function TicketTypeBadge({ type, label }: Readonly<{ type: string; label?: string }>) {
  return <ToneBadge tone={TYPE_TONES[type] ?? 'slate'}>{label ?? humanize(type)}</ToneBadge>;
}
