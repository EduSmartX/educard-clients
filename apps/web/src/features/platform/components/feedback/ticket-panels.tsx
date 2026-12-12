/**
 * The panels of a complaint / feedback ticket page: progress, the response form, who is
 * assigned, the GitHub issue, and the timeline.
 */
import { useEffect, useState, type ReactNode } from 'react';
import {
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Github,
  Link2,
  Loader2,
  Mail,
  Pencil,
  Reply,
  Unlink,
  UserCog,
  UserRoundCheck,
} from 'lucide-react';
import {
  FEEDBACK_STATUS,
  USER_ROLES,
  getFieldErrors,
  type PlatformFeedback,
  type PlatformTicketAssignee,
} from '@educard/shared';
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
import { NameAvatar, StaffRoleBadge, TICKET_STATUS_TONES } from '../common';
import {
  CONSOLE_CARD,
  CONSOLE_LABEL,
  ConsoleButton,
  ConsoleInput,
  ConsoleSelectTrigger,
  ConsoleTextarea,
  SectionCard,
  ToneBadge,
  type Tone,
} from '../console';
import { useTicketAssignees, useUpdatePlatformFeedback } from '../../hooks';
import { formatDateTime, formatRelative, humanize } from '../../utils/platform-format';

const STATUS_FLOW = [
  FEEDBACK_STATUS.OPEN,
  FEEDBACK_STATUS.IN_PROGRESS,
  FEEDBACK_STATUS.RESOLVED,
  FEEDBACK_STATUS.CLOSED,
] as const;

/* --------------------------------- Progress -------------------------------- */

function stageLabel(done: boolean, active: boolean) {
  if (done) {
    return 'Done';
  }
  return active ? 'Current stage' : 'Pending';
}

/** Open → In progress → Resolved → Closed, with the ticket's place marked. */
export function StatusStepper({ status }: Readonly<{ status: string }>) {
  const current = STATUS_FLOW.indexOf(status as (typeof STATUS_FLOW)[number]);
  return (
    <ol
      className={cn(
        CONSOLE_CARD,
        'grid grid-cols-2 gap-3 bg-[linear-gradient(90deg,#f0fdfa_0%,#ffffff_40%,#ffffff_60%,#f5f3ff_100%)] px-[18px] py-3.5 sm:grid-cols-4'
      )}
      aria-label="Ticket progress"
    >
      {STATUS_FLOW.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step}
            className="flex min-w-0 items-center gap-2.5"
            aria-current={active ? 'step' : undefined}
          >
            <span
              className={cn(
                'text-3xs grid h-6 w-6 flex-shrink-0 place-items-center rounded-full border font-bold',
                done &&
                  'border-transparent bg-[linear-gradient(110deg,#0d9488,#6d28d9)] text-white',
                active && 'border-violet-300 bg-[#f3efff] text-violet-700 ring-4 ring-violet-100',
                !done && !active && 'border-slate-200 bg-white text-slate-400'
              )}
            >
              {done ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : index + 1}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  'block truncate text-xs font-semibold',
                  active || done ? 'text-slate-900' : 'text-slate-400'
                )}
              >
                {humanize(step)}
              </span>
              <span className="text-3xs block text-slate-500">{stageLabel(done, active)}</span>
            </span>
            {index < STATUS_FLOW.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  'ml-auto hidden h-px flex-1 sm:block',
                  done ? 'bg-teal-400' : 'bg-slate-200'
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* --------------------------------- Response -------------------------------- */

const REMARKS_LIMIT = 2000;

// Selected state of each status choice in the response form.
const CHOICE_ACTIVE: Record<Tone, string> = {
  rose: 'border-rose-300 bg-rose-50 text-rose-700',
  amber: 'border-amber-300 bg-amber-50 text-amber-700',
  emerald: 'border-emerald-300 bg-[#e9f8f0] text-[#16845b]',
  slate: 'border-slate-300 bg-slate-100 text-slate-700',
  violet: 'border-violet-300 bg-[#f3efff] text-violet-700',
  teal: 'border-teal-300 bg-teal-50 text-teal-700',
  blue: 'border-sky-300 bg-sky-50 text-sky-700',
};

/** Status choice + remarks the school sees; saved together. */
export function ResponseForm({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const [status, setStatus] = useState(ticket.status);
  const [remarks, setRemarks] = useState(ticket.admin_remarks ?? '');
  const update = useUpdatePlatformFeedback();

  const reset = () => {
    setStatus(ticket.status);
    setRemarks(ticket.admin_remarks ?? '');
  };
  // Pick up the saved values after a save or when moving to another ticket.
  useEffect(() => {
    setStatus(ticket.status);
    setRemarks(ticket.admin_remarks ?? '');
  }, [ticket.public_id, ticket.status, ticket.admin_remarks]);

  const changed = status !== ticket.status || remarks !== (ticket.admin_remarks ?? '');
  const save = () => update.mutate({ id: ticket.public_id, status, admin_remarks: remarks });

  return (
    <SectionCard
      title="Response"
      description="Move the ticket along and tell the school what was done."
      icon={Reply}
      tone="teal"
    >
      <div className="space-y-4">
        <fieldset>
          <legend className={cn(CONSOLE_LABEL, 'mb-2')}>Status</legend>
          <div
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="radiogroup"
            aria-label="Status"
          >
            {STATUS_FLOW.map((value) => {
              const selected = status === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStatus(value)}
                  className={cn(
                    'flex h-9 items-center justify-center gap-1.5 rounded-[6px] border text-xs font-medium transition-colors',
                    selected
                      ? CHOICE_ACTIVE[TICKET_STATUS_TONES[value] ?? 'slate']
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden />}
                  {humanize(value)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="ticket-remarks" className={CONSOLE_LABEL}>
              Remarks for the school
            </label>
            <span className="text-3xs text-slate-400">
              {remarks.length}/{REMARKS_LIMIT}
            </span>
          </div>
          <ConsoleTextarea
            id="ticket-remarks"
            rows={4}
            value={remarks}
            maxLength={REMARKS_LIMIT}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="What was done, or what happens next"
            className="min-h-[96px]"
          />
          <p className="text-2xs mt-1.5 text-slate-500">
            The school sees these remarks with the ticket status.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <ConsoleButton variant="outline" onClick={reset} disabled={!changed || update.isPending}>
            Discard
          </ConsoleButton>
          <ConsoleButton onClick={save} disabled={!changed || update.isPending}>
            {update.isPending && <Loader2 className="animate-spin" aria-hidden />}
            Save changes
          </ConsoleButton>
        </div>
      </div>
    </SectionCard>
  );
}

/* -------------------------------- Assignee --------------------------------- */

const UNASSIGNED = '__unassigned__';

function AssigneeLine({ person }: Readonly<{ person: PlatformTicketAssignee }>) {
  return (
    <div className="flex items-start gap-2.5">
      <NameAvatar name={person.full_name} className="h-9 w-9" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-900">
          {person.full_name}
          <StaffRoleBadge role={person.role} label={person.role_display.replace('EduCard ', '')} />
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

function AssigneeGroup({
  label,
  people,
  describe,
}: Readonly<{
  label: string;
  people: PlatformTicketAssignee[];
  describe: (person: PlatformTicketAssignee) => string;
}>) {
  if (people.length === 0) {
    return null;
  }
  return (
    <>
      <SelectSeparator />
      <SelectGroup>
        <SelectLabel className="text-3xs tracking-wide text-slate-500 uppercase">
          {label}
        </SelectLabel>
        {people.map((person) => (
          <SelectItem key={person.public_id} value={person.public_id}>
            {person.full_name}
            {describe(person)}
          </SelectItem>
        ))}
      </SelectGroup>
    </>
  );
}

interface TicketAssigneeCardProps {
  ticket: PlatformFeedback;
  /** False for engineers: they work what they are given. */
  canAssign: boolean;
}

/**
 * Who works a complaint: an EduCard engineer to fix it, or an agent to explain the process.
 * Admins and the school's agent assign it (saved at once; the assignee gets an email);
 * an engineer sees who has it but cannot hand it on.
 */
export function TicketAssigneeCard({ ticket, canAssign }: Readonly<TicketAssigneeCardProps>) {
  const { data: people = [], isLoading } = useTicketAssignees(canAssign);
  const update = useUpdatePlatformFeedback();
  const assignee = ticket.assigned_to;
  const agent = ticket.organization_agent;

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
                <AssigneeGroup
                  label="Engineers · fix the issue"
                  people={people.filter((person) => person.role === USER_ROLES.EDUCARD_ENGINEER)}
                  describe={(person) => (person.designation ? ` · ${person.designation}` : '')}
                />
                <AssigneeGroup
                  label="Agents · explain the process"
                  people={people.filter((person) => person.role === USER_ROLES.EDUCARD_AGENT)}
                  describe={(person) =>
                    person.public_id === agent?.public_id ? ' · school agent' : ''
                  }
                />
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
          <p className="text-3xs text-slate-500">School agent: {agent.full_name}</p>
        )}
      </div>
    </SectionCard>
  );
}

/* ------------------------------- GitHub issue ------------------------------ */

// Mirrors the server check: https://github.com/<owner>/<repo>/(issues|pull)/<n>
const GITHUB_LINK =
  /^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/(\d+)\/?([?#].*)?$/i;

const describeLink = (url: string) => {
  const match = GITHUB_LINK.exec(url);
  if (!match) {
    return { repo: '', kind: 'Issue', number: '' };
  }
  const [owner, repo] = url.replace(/^https:\/\/(www\.)?github\.com\//i, '').split('/');
  return {
    repo: `${owner}/${repo}`,
    kind: match[2] === 'pull' ? 'Pull request' : 'Issue',
    number: match[3],
  };
};

/**
 * The GitHub issue (or pull request) where the fix is tracked. Complaints get one filed
 * automatically when GitHub tracking is on; anyone working the ticket, engineers included,
 * can link one, replace it, or unlink it.
 */
export function GithubIssueCard({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const update = useUpdatePlatformFeedback();
  const linked = ticket.github_issue_url;
  const [editing, setEditing] = useState(!linked);
  const [value, setValue] = useState(linked);
  const [error, setError] = useState('');

  const showLinked = () => {
    setValue(linked);
    setEditing(!linked);
    setError('');
  };
  useEffect(() => {
    setValue(linked);
    setEditing(!linked);
    setError('');
  }, [linked]);

  const save = (url: string) => {
    const trimmed = url.trim();
    if (trimmed && !GITHUB_LINK.test(trimmed)) {
      setError(
        'Paste a GitHub issue or pull request link, e.g. https://github.com/owner/repo/issues/12.'
      );
      return;
    }
    setError('');
    update.mutate(
      { id: ticket.public_id, github_issue_url: trimmed },
      {
        onError: (failure) => {
          const message = getFieldErrors(failure).github_issue_url;
          if (message) {
            setError(String(message));
          }
        },
      }
    );
  };

  const info = linked ? describeLink(linked) : null;

  return (
    <SectionCard
      title="GitHub issue"
      description="Where the fix is tracked. Update it on GitHub and here."
      icon={Github}
      tone="slate"
    >
      {linked && info && !editing ? (
        <div className="space-y-3">
          <a
            href={linked}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-2.5 rounded-[8px] border border-slate-200 bg-[linear-gradient(135deg,#f8fafc,#f5f3ff)] p-3 transition-colors hover:border-violet-300"
          >
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-slate-900 text-white">
              <Github className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                {info.number ? `#${info.number}` : 'Linked issue'}
                <ToneBadge tone="violet">{info.kind}</ToneBadge>
              </span>
              {info.repo && (
                <span className="text-3xs block truncate text-slate-500">{info.repo}</span>
              )}
            </span>
            <ExternalLink
              className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 group-hover:text-violet-600"
              aria-hidden
            />
          </a>
          <div className="flex flex-wrap gap-2">
            <ConsoleButton
              variant="outline"
              onClick={() => setEditing(true)}
              disabled={update.isPending}
            >
              <Pencil aria-hidden /> Change link
            </ConsoleButton>
            <ConsoleButton variant="ghost" onClick={() => save('')} disabled={update.isPending}>
              {update.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Unlink aria-hidden />
              )}
              Unlink
            </ConsoleButton>
          </div>
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            save(value);
          }}
        >
          {!linked && (
            <p className="text-3xs text-slate-500">
              No GitHub issue linked yet. Paste the issue or pull request link.
            </p>
          )}
          <ConsoleInput
            type="url"
            inputMode="url"
            placeholder="https://github.com/owner/repo/issues/12"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label="GitHub issue link"
            aria-invalid={!!error}
          />
          {error && <p className="text-3xs text-rose-600">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <ConsoleButton
              type="submit"
              disabled={update.isPending || !value.trim() || value.trim() === linked}
            >
              {update.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Link2 aria-hidden />
              )}
              Link issue
            </ConsoleButton>
            {linked && (
              <ConsoleButton type="button" variant="outline" onClick={showLinked}>
                Cancel
              </ConsoleButton>
            )}
          </div>
        </form>
      )}
    </SectionCard>
  );
}

/* --------------------------------- Timeline -------------------------------- */

const DOT_TONES = {
  rose: 'bg-rose-500 ring-rose-50',
  violet: 'bg-violet-500 ring-violet-50',
  amber: 'bg-amber-500 ring-amber-50',
  emerald: 'bg-emerald-500 ring-emerald-50',
} as const;

function TimelineItem({
  tone,
  title,
  children,
}: Readonly<{ tone: keyof typeof DOT_TONES; title: ReactNode; children: ReactNode }>) {
  return (
    <li className="relative">
      <span
        className={cn(
          'absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full ring-4',
          DOT_TONES[tone]
        )}
      />
      <p className="flex items-center gap-1 text-xs font-semibold text-slate-900">{title}</p>
      <p className="text-3xs text-slate-500">{children}</p>
    </li>
  );
}

/** "12 Dec 2026 · Asha": when and by whom, either part optional. */
const when = (at: string | null | undefined, by: string | null | undefined) =>
  [at ? formatDateTime(at) : '—', by].filter(Boolean).join(' · ');

/** Raised → assigned → being worked on → resolved / closed. */
export function TicketTimeline({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const closed =
    ticket.status === FEEDBACK_STATUS.RESOLVED || ticket.status === FEEDBACK_STATUS.CLOSED;
  return (
    <SectionCard title="Timeline" icon={Clock3} tone="amber">
      <ol className="relative space-y-4 border-l border-slate-200 pl-4">
        <TimelineItem tone="rose" title="Ticket raised">
          {when(ticket.created_at, ticket.user_name)}
        </TimelineItem>
        {ticket.assigned_to && (
          <TimelineItem tone="violet" title={`Assigned to ${ticket.assigned_to.full_name}`}>
            {when(ticket.assigned_at, ticket.assigned_by_name)}
          </TimelineItem>
        )}
        {ticket.status === FEEDBACK_STATUS.IN_PROGRESS && (
          <TimelineItem tone="amber" title="Being worked on">
            Marked in progress by EduCard
          </TimelineItem>
        )}
        {closed && (
          <TimelineItem
            tone="emerald"
            title={
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                {humanize(ticket.status)}
              </>
            }
          >
            {when(ticket.resolved_at, ticket.resolved_by_name)}
          </TimelineItem>
        )}
      </ol>
    </SectionCard>
  );
}
