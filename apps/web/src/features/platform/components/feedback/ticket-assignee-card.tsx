/**
 * Who works a complaint: an EduCard engineer to fix it, or an agent to explain the process.
 * Admins and the school's agent assign it (saved at once; the assignee gets an email);
 * an engineer sees who has it but cannot hand it on.
 */
import { Loader2, Mail, UserCog, UserRoundCheck } from 'lucide-react';
import { USER_ROLES, type PlatformFeedback, type PlatformTicketAssignee } from '@educard/shared';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { SectionCard } from '../common';
import { ConsoleButton, ConsoleSelectTrigger, ToneBadge, type Tone } from '../console';
import { useTicketAssignees, useUpdatePlatformFeedback } from '../../hooks';
import { formatRelative } from '../../utils/platform-format';

const UNASSIGNED = '__unassigned__';

const ROLE_TONE: Record<string, Tone> = {
  [USER_ROLES.EDUCARD_ENGINEER]: 'amber',
  [USER_ROLES.EDUCARD_AGENT]: 'blue',
};

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

function AssigneeLine({ person }: Readonly<{ person: PlatformTicketAssignee }>) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-2xs grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#f3efff,#ccfbf1)] font-bold text-violet-700">
        {initials(person.full_name)}
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-900">
          {person.full_name}
          <ToneBadge tone={ROLE_TONE[person.role] ?? 'slate'}>
            {person.role_display.replace('EduCard ', '')}
          </ToneBadge>
        </p>
        {person.designation && <p className="text-3xs text-slate-500">{person.designation}</p>}
        {person.email && (
          <a
            href={`mailto:${person.email}`}
            className="text-3xs inline-flex items-center gap-1 text-slate-500 hover:text-violet-700"
          >
            <Mail className="h-3 w-3" aria-hidden /> {person.email}
          </a>
        )}
      </div>
    </div>
  );
}

interface TicketAssigneeCardProps {
  ticket: PlatformFeedback;
  /** False for engineers: they work what they are given. */
  canAssign: boolean;
}

export function TicketAssigneeCard({ ticket, canAssign }: Readonly<TicketAssigneeCardProps>) {
  const { data: people = [], isLoading } = useTicketAssignees(canAssign);
  const update = useUpdatePlatformFeedback();
  const assignee = ticket.assigned_to;
  const agent = ticket.organization_agent;
  const engineers = people.filter((person) => person.role === USER_ROLES.EDUCARD_ENGINEER);
  const agents = people.filter((person) => person.role === USER_ROLES.EDUCARD_AGENT);

  const assign = (publicId: string) =>
    update.mutate({ id: ticket.public_id, assigned_to: publicId === UNASSIGNED ? '' : publicId });

  return (
    <SectionCard
      title="Assigned to"
      description={
        canAssign ? 'An engineer to fix it, or an agent to explain the process' : undefined
      }
      icon={UserCog}
      tone="violet"
    >
      <div className="space-y-3">
        {assignee ? (
          <div className="rounded-[7px] border border-slate-100 bg-[#f8f7ff] p-3">
            <AssigneeLine person={assignee} />
            <p className="text-3xs mt-2 text-slate-500">
              {ticket.assigned_by_name ? `Assigned by ${ticket.assigned_by_name}` : 'Assigned'}
              {ticket.assigned_at ? ` · ${formatRelative(ticket.assigned_at)}` : ''}
            </p>
          </div>
        ) : (
          <p className="text-2xs rounded-[7px] border border-dashed border-amber-200 bg-amber-50/60 px-3 py-2.5 text-amber-800">
            Nobody is working on this ticket yet.
          </p>
        )}

        {canAssign && (
          <div className="space-y-2">
            <Select
              value={assignee?.public_id ?? UNASSIGNED}
              onValueChange={assign}
              disabled={update.isPending || isLoading}
            >
              <ConsoleSelectTrigger aria-label="Assign the ticket">
                <SelectValue placeholder="Choose an engineer or agent" />
              </ConsoleSelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                {engineers.length > 0 && (
                  <>
                    <SelectSeparator />
                    <SelectGroup>
                      <SelectLabel className="text-3xs tracking-wide text-slate-500 uppercase">
                        Engineers · fix the issue
                      </SelectLabel>
                      {engineers.map((person) => (
                        <SelectItem key={person.public_id} value={person.public_id}>
                          {person.full_name}
                          {person.designation ? ` · ${person.designation}` : ''}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </>
                )}
                {agents.length > 0 && (
                  <>
                    <SelectSeparator />
                    <SelectGroup>
                      <SelectLabel className="text-3xs tracking-wide text-slate-500 uppercase">
                        Agents · explain the process
                      </SelectLabel>
                      {agents.map((person) => (
                        <SelectItem key={person.public_id} value={person.public_id}>
                          {person.full_name}
                          {person.public_id === agent?.public_id ? ' · school agent' : ''}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </>
                )}
              </SelectContent>
            </Select>
            {update.isPending && (
              <p className="text-3xs flex items-center gap-1.5 text-slate-500">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Saving…
              </p>
            )}
            {!isLoading && people.length === 0 && (
              <p className="text-3xs text-slate-500">
                No active engineers or agents yet. Add them under Company.
              </p>
            )}
            {agent && assignee?.public_id !== agent.public_id && (
              <ConsoleButton
                type="button"
                variant="outline"
                className="w-full"
                disabled={update.isPending}
                onClick={() => assign(agent.public_id)}
              >
                <UserRoundCheck aria-hidden /> Assign the school&apos;s agent ({agent.full_name})
              </ConsoleButton>
            )}
            <p className="text-3xs text-slate-500">
              The person assigned gets an email with the ticket
              {agent ? `, copied to ${agent.full_name} (school agent)` : ''}.
            </p>
          </div>
        )}

        {!canAssign && agent && (
          <p className={cn('text-3xs text-slate-500')}>School agent: {agent.full_name}</p>
        )}
      </div>
    </SectionCard>
  );
}
