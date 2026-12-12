import { useMemo } from 'react';
import {
  CheckCircle2,
  CircleDot,
  Inbox,
  Lock,
  MessageSquareWarning,
  Star,
  Timer,
} from 'lucide-react';
import {
  FEEDBACK_MODULE_OPTIONS,
  FEEDBACK_STATUS,
  FEEDBACK_TYPE_OPTIONS,
  SCHOOL_ROLE_OPTIONS,
  TICKET_ASSIGNEE_FILTER,
} from '@educard/shared';
import { useRole } from '@/hooks/use-role';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  CONSOLE_INPUT,
  CONSOLE_LABEL,
  ConsoleHeader,
  FilterSelect,
  ListCard,
  LocationFilters,
  MoreFilters,
  SearchField,
  StatCard,
  type Tone,
} from '../components/console';
import { FeedbackTable } from '../components/feedback/feedback-table';
import {
  useFeedbackSummary,
  useListFilters,
  useLocations,
  usePlatformFeedback,
  useReviewSummary,
  useTerritories,
  useTicketAssignees,
} from '../hooks';
import { formatNumber, territoryOptions } from '../utils/platform-format';

const FILTER_DEFAULTS = {
  feedback_type: '',
  module: '',
  status: '',
  role: '',
  state: '',
  city: '',
  territory: '',
  assigned_to: '',
  from_date: '',
  to_date: '',
};

// Filters tucked into the "Filters" popover; the button shows how many are set.
const MORE_FILTERS = ['state', 'city', 'from_date', 'to_date'] as const;

const STATUS_CARDS: {
  value: string;
  title: string;
  meta: string;
  tone: Tone;
  icon: typeof Inbox;
}[] = [
  {
    value: FEEDBACK_STATUS.OPEN,
    title: 'Open',
    meta: 'Waiting for a response',
    tone: 'rose',
    icon: CircleDot,
  },
  {
    value: FEEDBACK_STATUS.IN_PROGRESS,
    title: 'In progress',
    meta: 'Being worked on',
    tone: 'amber',
    icon: Timer,
  },
  {
    value: FEEDBACK_STATUS.RESOLVED,
    title: 'Resolved',
    meta: 'Fixed, school informed',
    tone: 'emerald',
    icon: CheckCircle2,
  },
  {
    value: FEEDBACK_STATUS.CLOSED,
    title: 'Closed',
    meta: 'No further action',
    tone: 'slate',
    icon: Lock,
  },
];

export default function PlatformFeedbackPage() {
  const list = useListFilters(FILTER_DEFAULTS);
  const { filters } = list;
  const { data, isLoading, isFetching } = usePlatformFeedback(list.params);
  // Card counts ignore the status filter itself, so every card keeps its number.
  const summaryParams = useMemo(
    () => ({ ...list.params, status: '', page: undefined }),
    [list.params]
  );
  const { data: summary, isLoading: summaryLoading } = useFeedbackSummary(summaryParams);
  const { data: reviews } = useReviewSummary();
  const { data: locations = [] } = useLocations();
  const { data: territories = [] } = useTerritories();
  const { isEducardEngineer } = useRole();
  const { data: assignees = [] } = useTicketAssignees(!isEducardEngineer);
  const assigneeOptions = [
    { value: TICKET_ASSIGNEE_FILTER.ME, label: 'Assigned to me' },
    { value: TICKET_ASSIGNEE_FILTER.UNASSIGNED, label: 'Unassigned' },
    ...assignees.map((person) => ({
      value: person.public_id,
      label: `${person.full_name} (${person.role_display.replace('EduCard ', '')})`,
    })),
  ];

  const statusCounts = summary?.by_status ?? {};
  const total = summary?.total ?? 0;

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Complaints & Feedback"
        icon={MessageSquareWarning}
        description={
          isEducardEngineer
            ? 'The tickets assigned to you. Open one to update its status and tell the school what was done.'
            : 'Every ticket raised by schools. Open one to assign it, reply and move it along.'
        }
      >
        {reviews?.average ? (
          <span className="text-2xs inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-amber-200 bg-gradient-to-r from-amber-50 to-white px-3">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
            <span className="font-semibold text-slate-900">{reviews.average.toFixed(1)}</span>
            <span className="text-slate-500">from {formatNumber(reviews.total)} app ratings</span>
          </span>
        ) : null}
      </ConsoleHeader>

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          icon={Inbox}
          tone="violet"
          title="All tickets"
          value={formatNumber(total)}
          meta="Matching filters"
          isLoading={summaryLoading}
          active={!filters.status}
          onClick={() => list.setFilter('status', '')}
        />
        {STATUS_CARDS.map((card) => (
          <StatCard
            key={card.value}
            icon={card.icon}
            tone={card.tone}
            title={card.title}
            value={formatNumber(statusCounts[card.value] ?? 0)}
            meta={card.meta}
            isLoading={summaryLoading}
            active={filters.status === card.value}
            onClick={() => list.toggleFilter('status', card.value)}
          />
        ))}
      </div>

      <ListCard
        toolbar={
          <>
            <SearchField
              placeholder="Search ticket, subject or school..."
              defaultValue={list.search}
              onSearch={list.onSearch}
            />
            <FilterSelect
              allLabel="Type: All"
              options={FEEDBACK_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))}
              value={filters.feedback_type}
              onChange={(value) => list.setFilter('feedback_type', value)}
            />
            <FilterSelect
              allLabel="Module: All"
              options={FEEDBACK_MODULE_OPTIONS}
              value={filters.module}
              onChange={(value) => list.setFilter('module', value)}
            />
            <FilterSelect
              allLabel="Raised by: Any"
              options={SCHOOL_ROLE_OPTIONS}
              value={filters.role}
              onChange={(value) => list.setFilter('role', value)}
            />
            {!isEducardEngineer && (
              <>
                <FilterSelect
                  allLabel="All territories"
                  options={territoryOptions(territories)}
                  value={filters.territory}
                  onChange={(value) => list.setFilter('territory', value)}
                />
                <FilterSelect
                  allLabel="Assigned to: Anyone"
                  options={assigneeOptions}
                  value={filters.assigned_to}
                  onChange={(value) => list.setFilter('assigned_to', value)}
                />
              </>
            )}
            <MoreFilters
              count={list.countSet(MORE_FILTERS)}
              onClear={() => list.clearFilters(MORE_FILTERS)}
            >
              <LocationFilters
                locations={locations}
                state={filters.state}
                city={filters.city}
                onChange={list.setFilters}
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className={CONSOLE_LABEL}>Raised from</span>
                  <Input
                    type="date"
                    value={filters.from_date}
                    max={filters.to_date || undefined}
                    onChange={(event) => list.setFilter('from_date', event.target.value)}
                    className={cn(CONSOLE_INPUT, 'text-2xs h-8')}
                  />
                </label>
                <label className="space-y-1">
                  <span className={CONSOLE_LABEL}>To</span>
                  <Input
                    type="date"
                    value={filters.to_date}
                    min={filters.from_date || undefined}
                    onChange={(event) => list.setFilter('to_date', event.target.value)}
                    className={cn(CONSOLE_INPUT, 'text-2xs h-8')}
                  />
                </label>
              </div>
            </MoreFilters>
          </>
        }
      >
        <FeedbackTable
          rows={data?.data ?? []}
          isLoading={isLoading || (isFetching && !data)}
          pagination={data?.pagination}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </ListCard>
    </div>
  );
}
