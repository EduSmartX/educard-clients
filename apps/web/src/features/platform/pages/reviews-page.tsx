import { useMemo } from 'react';
import { CheckCircle2, Clock, EyeOff, Star } from 'lucide-react';
import type { PlatformReview, PlatformReviewStatus } from '@educard/shared';
import {
  ConsoleHeader,
  ConsoleTable,
  FilterSelect,
  ListCard,
  SearchField,
  StatCard,
  StatusPill,
  type ConsoleColumn,
  type Tone,
} from '../components/console';
import {
  useApproveReview,
  useHideReview,
  useListFilters,
  usePlatformReviews,
  useReviewSummary,
} from '../hooks';
import { formatDateTime, formatNumber } from '../utils/platform-format';

// The page opens on the pending queue; an empty filter falls back to that default in the
// URL, so "all statuses" is kept as 'all' and sent to the API as no filter.
const FILTER_DEFAULTS = { status: 'pending' };
const ALL = 'all';

const STATUSES: {
  value: PlatformReviewStatus;
  title: string;
  meta: string;
  tone: Tone;
  icon: typeof Star;
}[] = [
  {
    value: 'pending',
    title: 'Pending',
    meta: 'Waiting for a decision',
    tone: 'amber',
    icon: Clock,
  },
  {
    value: 'approved',
    title: 'Approved',
    meta: 'Shown on the public pages',
    tone: 'emerald',
    icon: CheckCircle2,
  },
  {
    value: 'hidden',
    title: 'Hidden',
    meta: 'Kept off the public pages',
    tone: 'slate',
    icon: EyeOff,
  },
];

const STATUS_BY_VALUE = Object.fromEntries(STATUSES.map((status) => [status.value, status]));

const ACTION_BUTTON =
  'inline-flex h-7 items-center gap-1 rounded-[6px] border px-2.5 text-2xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

function Stars({ rating }: Readonly<{ rating: number }>) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden
          className={
            value <= rating
              ? 'h-3.5 w-3.5 fill-amber-400 text-amber-400'
              : 'h-3.5 w-3.5 text-slate-300'
          }
        />
      ))}
    </div>
  );
}

/**
 * Review moderation for EduCard admins (#265): reviews start pending, and only the ones an
 * admin approves appear on the public home page. Ratings without text cannot be approved;
 * hiding keeps a review in the console but off the public pages.
 */
export default function ReviewsPage() {
  const list = useListFilters(FILTER_DEFAULTS);
  const statusFilter = list.filters.status;
  const params = useMemo(
    () => (statusFilter === ALL ? { ...list.params, status: '' } : list.params),
    [list.params, statusFilter]
  );
  const { data, isLoading, isFetching } = usePlatformReviews(params);
  const { data: summary, isLoading: summaryLoading } = useReviewSummary();
  const approve = useApproveReview();
  const hide = useHideReview();
  const busyId = approve.isPending
    ? approve.variables
    : hide.isPending
      ? hide.variables
      : undefined;

  const columns = useMemo<ConsoleColumn<PlatformReview>[]>(
    () => [
      { key: 'rating', header: 'Rating', cell: (row) => <Stars rating={row.rating} /> },
      {
        key: 'review',
        header: 'Review',
        className: 'max-w-[360px]',
        cell: (row) =>
          row.review ? (
            <p className="text-2xs line-clamp-3 text-slate-700" title={row.review}>
              {row.review}
            </p>
          ) : (
            <span className="text-2xs text-slate-400 italic">Rating only, no text</span>
          ),
      },
      {
        key: 'reviewer',
        header: 'Reviewer',
        cell: (row) => (
          <div className="min-w-[160px]">
            <p className="font-semibold text-slate-900">{row.user_name}</p>
            <p className="text-3xs text-slate-500">
              {row.user_role} · {row.organization_name}
            </p>
          </div>
        ),
      },
      { key: 'created', header: 'Submitted', cell: (row) => formatDateTime(row.created_at) },
      {
        key: 'status',
        header: 'Status',
        cell: (row) => {
          const status = STATUS_BY_VALUE[row.status];
          return (
            <div className="flex flex-col items-start gap-0.5">
              <StatusPill tone={status?.tone ?? 'slate'}>{status?.title ?? row.status}</StatusPill>
              {row.moderated_by_name && row.moderated_at && (
                <span className="text-3xs text-slate-500">
                  {row.moderated_by_name} · {formatDateTime(row.moderated_at)}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'actions',
        header: '',
        cell: (row) => {
          const busy = busyId === row.public_id;
          return (
            <div className="flex items-center gap-1.5" data-row-control>
              {row.status !== 'approved' && (
                <button
                  type="button"
                  className={`${ACTION_BUTTON} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                  disabled={busy || !row.review.trim()}
                  title={row.review.trim() ? undefined : 'Only reviews with text can be shown'}
                  onClick={() => approve.mutate(row.public_id)}
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden />
                  Approve
                </button>
              )}
              {row.status !== 'hidden' && (
                <button
                  type="button"
                  className={`${ACTION_BUTTON} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`}
                  disabled={busy}
                  onClick={() => hide.mutate(row.public_id)}
                >
                  <EyeOff className="h-3 w-3" aria-hidden />
                  Hide
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [approve, hide, busyId]
  );

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Reviews"
        icon={Star}
        description="Ratings and reviews from school users. Approved reviews appear on the public home page."
      />

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {STATUSES.map((status) => (
          <StatCard
            key={status.value}
            icon={status.icon}
            tone={status.tone}
            title={status.title}
            value={formatNumber(summary?.status_counts?.[status.value] ?? 0)}
            meta={status.meta}
            isLoading={summaryLoading}
            active={statusFilter === status.value}
            onClick={() =>
              list.setFilter('status', statusFilter === status.value ? ALL : status.value)
            }
          />
        ))}
        <StatCard
          icon={Star}
          tone="violet"
          title="Average rating"
          value={summary?.average ? summary.average.toFixed(1) : '—'}
          meta={`From ${formatNumber(summary?.total ?? 0)} ratings`}
          isLoading={summaryLoading}
        />
      </div>

      <ListCard
        toolbar={
          <>
            <SearchField
              placeholder="Search review, school or reviewer..."
              value={list.search}
              onSearch={list.onSearch}
            />
            <FilterSelect
              allLabel="Status: All"
              options={STATUSES.map(({ value, title }) => ({ value, label: title }))}
              value={statusFilter === ALL ? '' : statusFilter}
              onChange={(value) => list.setFilter('status', value || ALL)}
            />
          </>
        }
      >
        <ConsoleTable
          columns={columns}
          rows={data?.data ?? []}
          getRowKey={(row) => row.public_id}
          isLoading={isLoading || (isFetching && !data)}
          emptyMessage="No reviews match these filters."
          pagination={data?.pagination}
          itemLabel="reviews"
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </ListCard>
    </div>
  );
}
