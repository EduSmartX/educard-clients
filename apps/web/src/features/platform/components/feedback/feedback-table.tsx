import { generatePath, useNavigate } from 'react-router-dom';
import { Github } from 'lucide-react';
import type { PlatformFeedback } from '@educard/shared';
import type { PaginationInfo } from '@/components/ui/data-table';
import { ROUTES } from '@/constants/app-config';
import { ConsoleTable, RowActions, type ConsoleColumn } from '../console';
import { formatDate } from '../../utils/platform-format';
import { TicketStatusPill, TicketTypeBadge } from './feedback-badges';

export const ticketPath = (ticket: Pick<PlatformFeedback, 'public_id'>) =>
  generatePath(ROUTES.PLATFORM.FEEDBACK_TICKET, { ticketId: ticket.public_id });

function buildColumns(
  showSchool: boolean,
  open: (row: PlatformFeedback) => void
): ConsoleColumn<PlatformFeedback>[] {
  return [
    {
      key: 'ticket',
      header: 'Ticket',
      cell: (row) => (
        <div className="min-w-[220px]">
          <p className="font-semibold text-slate-900">{row.subject}</p>
          <p className="text-3xs flex items-center gap-1.5 font-mono text-slate-500">
            {row.ticket_number}
            {row.github_issue_url && (
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-slate-900 px-1.5 py-px font-sans text-[9px] font-medium text-white"
                title="Has a linked GitHub issue"
              >
                <Github className="h-2.5 w-2.5" aria-hidden />
                {row.github_issue_number ? `#${row.github_issue_number}` : 'GitHub'}
              </span>
            )}
          </p>
        </div>
      ),
    },
    ...(showSchool
      ? [
          {
            key: 'school',
            header: 'School',
            cell: (row: PlatformFeedback) => (
              <div className="min-w-[150px]">
                <p>{row.organization_name}</p>
                <p className="text-3xs text-slate-500">
                  {[row.organization_city, row.organization_state].filter(Boolean).join(', ')}
                </p>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'type',
      header: 'Type',
      cell: (row) => <TicketTypeBadge type={row.feedback_type} label={row.feedback_type_display} />,
    },
    {
      key: 'module',
      header: 'Module',
      cell: (row) => row.module_display || <span className="text-slate-400">—</span>,
    },
    {
      key: 'raised-by',
      header: 'Raised by',
      cell: (row) => (
        <div>
          <p>{row.user_name}</p>
          <p className="text-3xs text-slate-500">{row.user_role_display}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => <TicketStatusPill status={row.status} label={row.status_display} />,
    },
    {
      key: 'assigned-to',
      header: 'Assigned to',
      cell: (row) =>
        row.assigned_to ? (
          <div className="min-w-[120px]">
            <p>{row.assigned_to.full_name}</p>
            <p className="text-3xs text-slate-500">
              {row.assigned_to.role_display.replace('EduCard ', '')}
            </p>
          </div>
        ) : (
          <span className="text-3xs text-amber-700">Unassigned</span>
        ),
    },
    { key: 'raised', header: 'Raised', cell: (row) => formatDate(row.created_at) },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'w-20',
      cell: (row) => (
        <RowActions
          label={row.subject}
          onEdit={() => open(row)}
          actions={
            row.github_issue_url
              ? [
                  {
                    label: 'Open GitHub issue',
                    icon: Github,
                    onSelect: () =>
                      window.open(row.github_issue_url, '_blank', 'noopener,noreferrer'),
                  },
                ]
              : []
          }
        />
      ),
    },
  ];
}

interface FeedbackTableProps {
  rows: PlatformFeedback[];
  isLoading: boolean;
  pagination?: PaginationInfo;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  /** Hide the school column when the table already sits on a school's page. */
  showSchool?: boolean;
}

/** Tickets table; a row opens the ticket's own page for review and status changes. */
export function FeedbackTable({
  rows,
  isLoading,
  pagination,
  onPageChange,
  onPageSizeChange,
  showSchool = true,
}: Readonly<FeedbackTableProps>) {
  const navigate = useNavigate();
  const open = (row: PlatformFeedback) => navigate(ticketPath(row));

  return (
    <ConsoleTable
      columns={buildColumns(showSchool, open)}
      rows={rows}
      isLoading={isLoading}
      getRowKey={(row) => row.public_id}
      onRowClick={open}
      emptyMessage="No tickets match these filters"
      itemLabel="tickets"
      pagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}
