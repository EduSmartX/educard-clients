/**
 * One complaint / feedback ticket: what the school reported, who raised it, and the
 * status + remarks the school sees.
 */
import type { ReactNode } from 'react';
import { Link, generatePath, useNavigate, useParams } from 'react-router-dom';
import {
  FileText,
  Github,
  Mail,
  MapPin,
  MessageSquareWarning,
  Paperclip,
  Phone,
  School,
  UserRound,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { NameAvatar, TicketStatusPill, TicketTypeBadge } from '../components/common';
import {
  BackLink,
  CONSOLE_LABEL,
  ConsoleButton as Button,
  EmptyState,
  SectionCard,
  ToneBadge,
} from '../components/console';
import {
  GithubIssueCard,
  ResponseForm,
  StatusStepper,
  TicketAssigneeCard,
  TicketTimeline,
} from '../components/feedback/ticket-panels';
import { usePlatformFeedbackTicket } from '../hooks';
import { formatRelative } from '../utils/platform-format';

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

/** A tel: / mailto: link, or null (so InfoRow shows a dash) when the value is empty. */
const contactLink = (scheme: 'tel' | 'mailto', value: string | null | undefined) =>
  value ? (
    <a href={`${scheme}:${value}`} className="hover:text-violet-700 hover:underline">
      {value}
    </a>
  ) : null;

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

/**
 * Back goes to wherever the ticket was opened from (list or school page), else the list.
 * Engineers see the school's name without a link, as they have no schools of their own and
 * the profile would not open.
 */
export default function FeedbackDetailPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const { data: ticket, isLoading, isError } = usePlatformFeedbackTicket(ticketId);
  const { isEducardEngineer } = useRole();
  const backLink = (
    <BackLink to={ROUTES.PLATFORM.FEEDBACK} trail={['Complaints', ticket?.ticket_number]} />
  );

  if (isLoading) {
    return <TicketSkeleton />;
  }

  if (isError || !ticket) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyState
          icon={MessageSquareWarning}
          title="Ticket not found"
          description="It may have been removed, or it belongs to a school you do not look after."
          action={
            <Button variant="outline" onClick={() => navigate(ROUTES.PLATFORM.FEEDBACK)}>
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

  return (
    <div className="flex flex-col gap-4">
      {backLink}

      <div className="mb-1.5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
              {ticket.module_display && <ToneBadge tone="teal">{ticket.module_display}</ToneBadge>}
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
          <Button variant="outline" className="flex-shrink-0" asChild>
            <a href={ticket.github_issue_url} target="_blank" rel="noopener noreferrer">
              <Github aria-hidden />
              {ticket.github_issue_number
                ? `GitHub #${ticket.github_issue_number}`
                : 'GitHub issue'}
            </a>
          </Button>
        )}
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
              <div className="mb-3 flex items-center gap-2.5">
                <NameAvatar name={ticket.organization_name} className="h-9 w-9" />
                <span className="truncate text-xs font-semibold text-slate-900">
                  {ticket.organization_name}
                </span>
              </div>
            ) : (
              <Link to={schoolPath} className="group mb-3 flex items-center gap-2.5">
                <NameAvatar name={ticket.organization_name} className="h-9 w-9" />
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
                {contactLink('tel', ticket.user_phone)}
              </InfoRow>
              <InfoRow icon={Mail} label="Email">
                {contactLink('mailto', ticket.user_email)}
              </InfoRow>
            </div>
          </SectionCard>

          <TicketTimeline ticket={ticket} />
        </aside>
      </div>
    </div>
  );
}
