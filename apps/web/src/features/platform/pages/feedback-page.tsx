import { useMemo } from 'react';
import {
  CheckCircle2,
  CircleDot,
  Inbox,
  Lock,
  MessageSquareWarning,
  SlidersHorizontal,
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { cn } from '@/lib/utils';
import {
  CONSOLE_CARD,
  CONSOLE_INPUT,
  CONSOLE_LABEL,
  CONSOLE_SECONDARY_BUTTON,
  ConsoleHeader,
  FilterSelect,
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
  const onSearch = useDebouncedCallback((value: string) => list.setSearch(value), 350);

  const cities = useMemo(() => {
    const chosen = locations.find((location) => location.state === filters.state);
    const all = chosen ? chosen.cities : locations.flatMap((location) => location.cities);
    return [...new Set(all)].sort((a, b) => a.localeCompare(b));
  }, [locations, filters.state]);

  const statusCounts = summary?.by_status ?? {};
  const total = summary?.total ?? 0;
  const moreFilterCount = MORE_FILTERS.filter((key) => filters[key]).length;
  const toggleStatus = (value: string) =>
    list.setFilter('status', filters.status === value ? '' : value);

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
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
      </div>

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
            onClick={() => toggleStatus(card.value)}
          />
        ))}
      </div>

      <section className={cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4')}>
        <div className="mb-[15px] flex w-full flex-col gap-[9px] sm:flex-row sm:flex-wrap sm:items-center">
          <SearchField
            placeholder="Search ticket, subject or school..."
            defaultValue={list.search}
            onSearch={(value) => onSearch.schedule(value)}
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
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  CONSOLE_SECONDARY_BUTTON,
                  moreFilterCount && 'border-violet-300 text-violet-700'
                )}
              >
                <SlidersHorizontal aria-hidden />
                Filters{moreFilterCount ? ` (${moreFilterCount})` : ''}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 space-y-3 rounded-xl p-4">
              <FilterSelect
                className="w-full"
                allLabel="All states"
                options={locations.map(({ state }) => ({ value: state, label: state }))}
                value={filters.state}
                onChange={(value) => list.setFilters({ state: value, city: '' })}
              />
              <FilterSelect
                className="w-full"
                allLabel="All cities"
                options={cities.map((city) => ({ value: city, label: city }))}
                value={filters.city}
                onChange={(value) => list.setFilter('city', value)}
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
              {moreFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-slate-600"
                  onClick={() =>
                    list.setFilters(Object.fromEntries(MORE_FILTERS.map((key) => [key, ''])))
                  }
                >
                  Clear these filters
                </Button>
              )}
            </PopoverContent>
          </Popover>
        </div>

        <FeedbackTable
          rows={data?.data ?? []}
          isLoading={isLoading || (isFetching && !data)}
          pagination={data?.pagination}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </section>
    </div>
  );
}
