/**
 * One complaint / feedback ticket: what the school reported, who raised it, and the
 * status + remarks the school sees. Replaces the old pop-up dialog.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams, generatePath } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Github,
  Loader2,
  Mail,
  MapPin,
  MessageSquareWarning,
  Paperclip,
  Phone,
  Reply,
  School,
  UserRound,
} from 'lucide-react';
import { FEEDBACK_STATUS, type PlatformFeedback } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import { EmptyState, SectionCard } from '../components/common';
import {
  CONSOLE_CARD,
  CONSOLE_LABEL,
  CONSOLE_PRIMARY_BUTTON,
  CONSOLE_SECONDARY_BUTTON,
  CONSOLE_TEXTAREA,
  ToneBadge,
  type Tone,
} from '../components/console';
import {
  TICKET_STATUS_TONES,
  TicketStatusPill,
  TicketTypeBadge,
} from '../components/feedback/feedback-badges';
import { TicketAssigneeCard } from '../components/feedback/ticket-assignee-card';
import { GithubIssueCard } from '../components/feedback/github-issue-card';
import { SchoolAvatar } from '../components/organization/school-badges';
import { useRole } from '@/hooks/use-role';
import { usePlatformFeedbackTicket, useUpdatePlatformFeedback } from '../hooks';
import { formatDateTime, formatRelative, humanize } from '../utils/platform-format';

const STATUS_FLOW = [
  FEEDBACK_STATUS.OPEN,
  FEEDBACK_STATUS.IN_PROGRESS,
  FEEDBACK_STATUS.RESOLVED,
  FEEDBACK_STATUS.CLOSED,
] as const;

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

/* ------------------------------------------------------------------ */

/** Open → In progress → Resolved → Closed, with the ticket's place marked. */
function StatusStepper({ status }: Readonly<{ status: string }>) {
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
              <span className="text-3xs block text-slate-500">
                {done ? 'Done' : active ? 'Current stage' : 'Pending'}
              </span>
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

/** A label / value line in the side cards. */
function InfoRow({
  icon: Icon,
  label,
  children,
}: Readonly<{ icon: typeof Mail; label: string; children: ReactNode }>) {
  return (
    <div className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
      <span className="mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-[6px] bg-slate-50 text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-3xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
        <div className="text-xs break-words text-slate-800">
          {children || <span className="text-slate-400">—</span>}
        </div>
      </div>
    </div>
  );
}

/** Status choice + remarks the school sees; saved together. */
function ResponseForm({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const [status, setStatus] = useState(ticket.status);
  const [remarks, setRemarks] = useState(ticket.admin_remarks ?? '');
  const update = useUpdatePlatformFeedback();

  // Pick up the saved values after a save or when moving to another ticket.
  useEffect(() => {
    setStatus(ticket.status);
    setRemarks(ticket.admin_remarks ?? '');
  }, [ticket.public_id, ticket.status, ticket.admin_remarks]);

  const changed = status !== ticket.status || remarks !== (ticket.admin_remarks ?? '');
  const reset = () => {
    setStatus(ticket.status);
    setRemarks(ticket.admin_remarks ?? '');
  };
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
          <Textarea
            id="ticket-remarks"
            rows={4}
            value={remarks}
            maxLength={REMARKS_LIMIT}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="What was done, or what happens next"
            className={cn(CONSOLE_TEXTAREA, 'min-h-[96px]')}
          />
          <p className="text-2xs mt-1.5 text-slate-500">
            The school sees these remarks with the ticket status.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button
            variant="outline"
            className={CONSOLE_SECONDARY_BUTTON}
            onClick={reset}
            disabled={!changed || update.isPending}
          >
            Discard
          </Button>
          <Button
            className={CONSOLE_PRIMARY_BUTTON}
            onClick={save}
            disabled={!changed || update.isPending}
          >
            {update.isPending && <Loader2 className="animate-spin" aria-hidden />}
            Save changes
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}

function TicketSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-14 w-full" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export default function FeedbackDetailPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: ticket, isLoading, isError } = usePlatformFeedbackTicket(ticketId);
  const { isEducardEngineer } = useRole();

  // Back to wherever the ticket was opened from (list or school page), else the list.
  const goBack = () =>
    location.key === 'default' ? navigate(ROUTES.PLATFORM.FEEDBACK) : navigate(-1);

  const backButton = (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Complaints
      {ticket ? ` / ${ticket.ticket_number}` : ''}
    </button>
  );

  if (isLoading) {
    return <TicketSkeleton />;
  }

  if (isError || !ticket) {
    return (
      <div className="space-y-4">
        {backButton}
        <EmptyState
          icon={MessageSquareWarning}
          title="Ticket not found"
          description="It may have been removed, or it belongs to a school you do not look after."
          action={
            <Button
              variant="outline"
              className={CONSOLE_SECONDARY_BUTTON}
              onClick={() => navigate(ROUTES.PLATFORM.FEEDBACK)}
            >
              Back to complaints
            </Button>
          }
        />
      </div>
    );
  }

  const schoolPath = generatePath(ROUTES.PLATFORM.ORGANIZATION, {
    id: ticket.organization_public_id,
  });
  const place = [ticket.organization_city, ticket.organization_state].filter(Boolean).join(', ');
  const closed =
    ticket.status === FEEDBACK_STATUS.RESOLVED || ticket.status === FEEDBACK_STATUS.CLOSED;

  return (
    <div className="flex flex-col gap-4">
      {backButton}

      <div className="mb-1.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#f43f5e_0%,#db2777_45%,#7c3aed_100%)] text-white shadow-[0_6px_16px_-6px_rgba(219,39,119,0.55)]">
              <MessageSquareWarning className="h-[22px] w-[22px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-3xs rounded-[5px] border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-600">
                  {ticket.ticket_number}
                </span>
                <TicketStatusPill status={ticket.status} label={ticket.status_display} />
                <TicketTypeBadge type={ticket.feedback_type} label={ticket.feedback_type_display} />
                {ticket.module_display && (
                  <ToneBadge tone="teal">{ticket.module_display}</ToneBadge>
                )}
              </div>
              <h1 className="text-[1.4375rem] leading-8 font-bold tracking-[-0.02em] break-words text-slate-900">
                {ticket.subject}
              </h1>
              <p className="mt-0.5 text-xs text-slate-600">
                Raised by {ticket.user_name} at {ticket.organization_name} ·{' '}
                {formatRelative(ticket.created_at)}
              </p>
            </div>
          </div>
          {ticket.github_issue_url && (
            <Button
              variant="outline"
              className={cn(CONSOLE_SECONDARY_BUTTON, 'flex-shrink-0')}
              asChild
            >
              <a href={ticket.github_issue_url} target="_blank" rel="noopener noreferrer">
                <Github aria-hidden />
                {ticket.github_issue_number
                  ? `GitHub #${ticket.github_issue_number}`
                  : 'GitHub issue'}
              </a>
            </Button>
          )}
        </div>
      </div>

      <StatusStepper status={ticket.status} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <SectionCard title="What the school reported" icon={FileText} tone="rose">
            <p className="rounded-[7px] border border-slate-100 bg-[#f8f7ff] p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-700">
              {ticket.description}
            </p>
            {ticket.attachments.length > 0 && (
              <div className="mt-4">
                <p className={cn(CONSOLE_LABEL, 'mb-2')}>
                  Attachments ({ticket.attachments.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((file) => (
                    <a
                      key={file.public_id}
                      href={file.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-2xs inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:border-violet-300 hover:text-violet-700"
                    >
                      <Paperclip className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                      <span className="truncate">{file.file_name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          <ResponseForm ticket={ticket} />
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <TicketAssigneeCard ticket={ticket} canAssign={!isEducardEngineer} />
          <GithubIssueCard ticket={ticket} />

          <SectionCard title="School" icon={School}>
            {isEducardEngineer ? (
              // Engineers have no schools of their own, so the profile would not open.
              <div className="mb-3 flex items-center gap-2.5">
                <SchoolAvatar name={ticket.organization_name} className="h-9 w-9" />
                <span className="truncate text-xs font-semibold text-slate-900">
                  {ticket.organization_name}
                </span>
              </div>
            ) : (
              <Link to={schoolPath} className="group mb-3 flex items-center gap-2.5">
                <SchoolAvatar name={ticket.organization_name} className="h-9 w-9" />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-slate-900 group-hover:text-violet-700">
                    {ticket.organization_name}
                  </span>
                  <span className="text-3xs block text-slate-500">Open school profile</span>
                </span>
              </Link>
            )}
            <InfoRow icon={MapPin} label="Location">
              {place}
            </InfoRow>
          </SectionCard>

          <SectionCard title="Raised by" icon={UserRound} tone="teal">
            <div className="divide-y divide-slate-100">
              <InfoRow icon={UserRound} label="Name">
                {ticket.user_name}
                {ticket.user_role_display && (
                  <span className="ml-1.5 align-middle">
                    <ToneBadge tone="violet">{ticket.user_role_display}</ToneBadge>
                  </span>
                )}
              </InfoRow>
              <InfoRow icon={Phone} label="Phone">
                {ticket.user_phone && (
                  <a
                    href={`tel:${ticket.user_phone}`}
                    className="hover:text-violet-700 hover:underline"
                  >
                    {ticket.user_phone}
                  </a>
                )}
              </InfoRow>
              <InfoRow icon={Mail} label="Email">
                {ticket.user_email && (
                  <a
                    href={`mailto:${ticket.user_email}`}
                    className="hover:text-violet-700 hover:underline"
                  >
                    {ticket.user_email}
                  </a>
                )}
              </InfoRow>
            </div>
          </SectionCard>

          <SectionCard title="Timeline" icon={Clock3} tone="amber">
            <ol className="relative space-y-4 border-l border-slate-200 pl-4">
              <li className="relative">
                <span className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full bg-rose-500 ring-4 ring-rose-50" />
                <p className="text-xs font-semibold text-slate-900">Ticket raised</p>
                <p className="text-3xs text-slate-500">
                  {formatDateTime(ticket.created_at)} · {ticket.user_name}
                </p>
              </li>
              {ticket.assigned_to && (
                <li className="relative">
                  <span className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full bg-violet-500 ring-4 ring-violet-50" />
                  <p className="text-xs font-semibold text-slate-900">
                    Assigned to {ticket.assigned_to.full_name}
                  </p>
                  <p className="text-3xs text-slate-500">
                    {ticket.assigned_at ? formatDateTime(ticket.assigned_at) : '—'}
                    {ticket.assigned_by_name ? ` · ${ticket.assigned_by_name}` : ''}
                  </p>
                </li>
              )}
              {ticket.status === FEEDBACK_STATUS.IN_PROGRESS && (
                <li className="relative">
                  <span className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full bg-amber-500 ring-4 ring-amber-50" />
                  <p className="text-xs font-semibold text-slate-900">Being worked on</p>
                  <p className="text-3xs text-slate-500">Marked in progress by EduCard</p>
                </li>
              )}
              {closed && (
                <li className="relative">
                  <span className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />
                  <p className="flex items-center gap-1 text-xs font-semibold text-slate-900">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                    {humanize(ticket.status)}
                  </p>
                  <p className="text-3xs text-slate-500">
                    {ticket.resolved_at ? formatDateTime(ticket.resolved_at) : '—'}
                    {ticket.resolved_by_name ? ` · ${ticket.resolved_by_name}` : ''}
                  </p>
                </li>
              )}
            </ol>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
