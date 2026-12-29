/**
 * ID card approvals - the cards EduCard designed, grouped by order, one row per class.
 *
 * Overview tiles double as filters (waiting / changes requested / approved / cancelled);
 * each class row says who has approved or who is still awaited, with one clear action.
 * EduCard's requests to fix student details before it sends a class's cards count as
 * changes requested and show as class rows too; their students open in a dialog.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  IdCard,
  Layers,
  PenLine,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { formatDate, type IdCardCorrectionLine, type IdCardProofSummary } from '@educard/shared';
import { LoadErrorNotice, PageHeader, SearchInput } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { COMPANY_NAME, ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import {
  CorrectionStudentsDialog,
  SchoolDetailsMissing,
  correctionSummary,
} from '../components/id-card-corrections-panel';
import { ProofStatusBadge } from '../components/proof-status-badge';
import { StoreEmptyState } from '../components/store-empty-state';
import { useIdCardCorrections, useProofs } from '../hooks/use-store';

type Bucket = 'waiting' | 'changes' | 'approved' | 'cancelled';
type Filter = Bucket | 'all';

/** Where a proof stands, as the school sees it. */
function bucketOf(proof: IdCardProofSummary): Bucket {
  if (proof.order_status === 'cancelled') {
    return 'cancelled';
  }
  if (proof.status === 'approved') {
    return 'approved';
  }
  if (proof.status === 'changes_requested') {
    return 'changes';
  }
  return 'waiting';
}

const BUCKETS: Record<
  Bucket,
  { label: string; icon: LucideIcon; tile: string; iconBox: string; accent: string }
> = {
  waiting: {
    label: 'Waiting for approval',
    icon: Clock3,
    tile: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30',
    iconBox: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    accent: 'bg-amber-400',
  },
  changes: {
    label: 'Changes requested',
    icon: PenLine,
    tile: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/30',
    iconBox: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
    accent: 'bg-rose-400',
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle2,
    tile: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30',
    iconBox: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    accent: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Order cancelled',
    icon: Ban,
    tile: 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40',
    iconBox: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    accent: 'bg-slate-300 dark:bg-slate-600',
  },
};
const BUCKET_ORDER: Bucket[] = ['waiting', 'changes', 'approved', 'cancelled'];

/** "Approved by Vinod Reddem" / "Waiting for School admin or Class teacher (…)". */
function approvalLine(proof: IdCardProofSummary): string {
  const approvedBy = proof.decisions
    .filter((row) => row.decision === 'approved' && row.decided_by)
    .map((row) => row.decided_by);
  const changesBy = proof.decisions
    .filter((row) => row.decision === 'changes_requested' && row.decided_by)
    .map((row) => row.decided_by);
  if (changesBy.length) {
    return `Changes asked by ${[...new Set(changesBy)].join(' and ')}`;
  }
  if (approvedBy.length) {
    return `Approved by ${[...new Set(approvedBy)].join(' and ')}`;
  }
  const waitingFor = proof.decisions
    .filter((row) => !row.decision && !row.not_needed)
    .map((row) =>
      row.required_person ? `${row.role_label} (${row.required_person})` : row.role_label
    );
  if (!waitingFor.length) {
    return '';
  }
  const joiner = proof.approval_rule === 'any' ? ' or ' : ' and ';
  return `Waiting for ${waitingFor.join(joiner)}`;
}

/** A count still waiting on a list shows a dash, so a partial number never reads as final. */
function OverviewTile({
  bucket,
  count,
  pending,
  active,
  onClick,
}: Readonly<{
  bucket: Bucket;
  count: number;
  pending: boolean;
  active: boolean;
  onClick: () => void;
}>) {
  const { label, icon: Icon, tile, iconBox } = BUCKETS[bucket];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex items-center gap-3 rounded-xl border p-4 text-left transition-shadow hover:shadow-md',
        tile,
        active && 'ring-primary ring-2 ring-offset-2'
      )}
    >
      <span
        className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', iconBox)}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span>
        <span className="block text-2xl leading-none font-bold" aria-busy={pending}>
          {pending ? '–' : count}
        </span>
        <span className="text-muted-foreground mt-1 block text-sm">{label}</span>
      </span>
    </button>
  );
}

function ClassRow({ proof, onOpen }: Readonly<{ proof: IdCardProofSummary; onOpen: () => void }>) {
  const bucket = bucketOf(proof);
  const { iconBox, accent } = BUCKETS[bucket];
  const needsMe = proof.can_decide && bucket === 'waiting' && !proof.my_decision;
  const line = approvalLine(proof);

  return (
    <div className="hover:bg-muted/40 relative flex flex-wrap items-center gap-4 px-5 py-4 transition-colors">
      <span className={cn('absolute inset-y-3 left-0 w-1 rounded-r', accent)} aria-hidden />
      <span
        className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', iconBox)}
      >
        <IdCard className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold">{proof.class_name || 'Whole school'}</span>
          <ProofStatusBadge
            status={proof.status}
            label={proof.status_label}
            cancelled={bucket === 'cancelled'}
          />
          {needsMe && (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
              Your approval needed
            </span>
          )}
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {proof.student_count} student{proof.student_count === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5" aria-hidden />
            Version {proof.version}
          </span>
          <span>{proof.product_name}</span>
        </p>
        {line && <p className="text-sm">{line}</p>}
      </div>
      <Button
        size="sm"
        variant={needsMe ? 'default' : 'outline'}
        onClick={onOpen}
        className="shrink-0"
      >
        {needsMe ? 'Review & approve' : 'View cards'}
        <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
      </Button>
    </div>
  );
}

/** A class row: a proof to approve, or EduCard's request to fix details first. */
type Entry =
  | { kind: 'proof'; proof: IdCardProofSummary }
  | { kind: 'correction'; line: IdCardCorrectionLine };

function entryOf(entry: Entry) {
  const row = entry.kind === 'proof' ? entry.proof : entry.line;
  return {
    bucket: entry.kind === 'proof' ? bucketOf(entry.proof) : ('changes' as Bucket),
    row,
    key: entry.kind === 'proof' ? entry.proof.public_id : `fix-${entry.line.class_public_id}`,
  };
}

/** EduCard's change request for a class, like a proof row; its students open in a dialog. */
function CorrectionRow({
  line,
  onOpen,
}: Readonly<{ line: IdCardCorrectionLine; onOpen: () => void }>) {
  const { iconBox, accent } = BUCKETS.changes;
  const open = line.open_count > 0 || line.school_missing.length > 0;
  return (
    <div className="hover:bg-muted/40 relative flex flex-wrap items-center gap-4 px-5 py-4 transition-colors">
      <span className={cn('absolute inset-y-3 left-0 w-1 rounded-r', accent)} aria-hidden />
      <span
        className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', iconBox)}
      >
        <IdCard className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold">{line.class_name}</span>
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">
            Changes requested by {COMPANY_NAME}
          </span>
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {correctionSummary(line)}
          </span>
          <span>{line.product_name}</span>
        </p>
        <SchoolDetailsMissing labels={line.school_missing} />
      </div>
      <Button
        size="sm"
        variant={open ? 'default' : 'outline'}
        onClick={onOpen}
        className="shrink-0"
      >
        {open ? 'Fix details' : 'View details'}
        <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
      </Button>
    </div>
  );
}

const correctionKey = (line: IdCardCorrectionLine) =>
  `${line.order_public_id}:${line.class_public_id}`;

/** The open correction is looked up by key, so its dialog follows fresh data and closes once fixed. */
export default function StoreProofsPage() {
  const navigate = useNavigate();
  const proofsQuery = useProofs();
  const correctionsQuery = useIdCardCorrections();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [fixingKey, setFixingKey] = useState<string | null>(null);

  const { data } = proofsQuery;
  const proofs = useMemo(() => data?.data ?? [], [data]);
  const corrections = useMemo(() => correctionsQuery.data ?? [], [correctionsQuery.data]);
  const fixing = corrections.find((line) => correctionKey(line) === fixingKey) ?? null;
  const proofsFailed = proofsQuery.isError && !data;
  const correctionsFailed = correctionsQuery.isError && !correctionsQuery.data;
  // Either list still loading shows the skeleton only while there is nothing to show yet.
  const isLoading = proofsQuery.isLoading || correctionsQuery.isLoading;
  // EduCard's requests first: they are what the school has to act on.
  const entries = useMemo<Entry[]>(
    () => [
      ...corrections.map((line) => ({ kind: 'correction' as const, line })),
      ...proofs.map((proof) => ({ kind: 'proof' as const, proof })),
    ],
    [corrections, proofs]
  );
  const counts = useMemo(() => {
    const result: Record<Bucket, number> = { waiting: 0, changes: 0, approved: 0, cancelled: 0 };
    for (const entry of entries) {
      result[entryOf(entry).bucket] += 1;
    }
    return result;
  }, [entries]);
  // Proofs fill every tile; EduCard's fix requests only ever count as changes requested.
  const countPending = (bucket: Bucket) =>
    proofsQuery.isLoading || (bucket === 'changes' && correctionsQuery.isLoading);

  // Filtered, then grouped by order, newest order first.
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const byOrder = new Map<string, Entry[]>();
    for (const entry of entries) {
      const { bucket, row } = entryOf(entry);
      const matches =
        !query ||
        row.class_name.toLowerCase().includes(query) ||
        row.order_number.toLowerCase().includes(query) ||
        row.product_name.toLowerCase().includes(query);
      if ((filter === 'all' || bucket === filter) && matches) {
        byOrder.set(row.order_number, [...(byOrder.get(row.order_number) ?? []), entry]);
      }
    }
    // Order numbers end in the order's running number, so newest first is the highest one,
    // whichever list (proofs or fix requests) an order came from.
    const sequence = (orderNumber: string) => Number(orderNumber.split('-').at(-1)) || 0;
    return [...byOrder.entries()].sort(([a], [b]) => sequence(b) - sequence(a));
  }, [entries, filter, search]);

  const open = (proof: IdCardProofSummary) =>
    navigate(ROUTES.STORE.PROOF.replace(':proofId', proof.public_id));
  const toggle = (bucket: Bucket) => setFilter((current) => (current === bucket ? 'all' : bucket));

  return (
    <div className="space-y-6">
      <PageHeader
        title="ID card approvals"
        description={`Check the designed ID cards for every student, then approve them so ${COMPANY_NAME} can print`}
        icon={ClipboardCheck}
      />

      {isLoading && entries.length === 0 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BUCKET_ORDER.map((bucket) => (
              <Skeleton key={bucket} className="h-20 w-full" />
            ))}
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      )}
      {proofsFailed && (
        <LoadErrorNotice
          what="the ID cards to approve"
          onRetry={() => proofsQuery.refetch()}
          retrying={proofsQuery.isFetching}
        />
      )}
      {correctionsFailed && (
        <LoadErrorNotice
          what={`${COMPANY_NAME}'s requests to fix details`}
          onRetry={() => correctionsQuery.refetch()}
          retrying={correctionsQuery.isFetching}
        />
      )}
      {!isLoading && entries.length === 0 && !proofsFailed && !correctionsFailed && (
        <StoreEmptyState
          title="Nothing to approve yet"
          description="When {company} has designed the ID cards for an order, they will appear here for you to check."
        />
      )}
      {entries.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BUCKET_ORDER.map((bucket) => (
              <OverviewTile
                key={bucket}
                bucket={bucket}
                count={counts[bucket]}
                pending={countPending(bucket)}
                active={filter === bucket}
                onClick={() => toggle(bucket)}
              />
            ))}
          </div>
          {isLoading && (
            <p className="text-muted-foreground text-sm" role="status">
              Still loading some classes…
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">
              {filter === 'all' ? (
                'Showing every class.'
              ) : (
                <>
                  Showing <strong className="text-foreground">{BUCKETS[filter].label}</strong>.{' '}
                  <button
                    type="button"
                    className="text-primary font-medium underline-offset-2 hover:underline"
                    onClick={() => setFilter('all')}
                  >
                    Show all
                  </button>
                </>
              )}
            </p>
            <SearchInput
              className="w-full sm:w-72"
              value={search}
              onSearch={setSearch}
              placeholder="Search class or order number"
            />
          </div>

          {groups.length === 0 ? (
            <div className="rounded-xl border border-dashed py-12 text-center">
              <p className="font-medium">No ID cards match</p>
              <p className="text-muted-foreground mt-1 text-sm">Try another status or search.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map(([orderNumber, rows]) => (
                <Card key={orderNumber} className="overflow-hidden p-0">
                  <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                    <div>
                      <p className="font-semibold">Order {orderNumber}</p>
                      <p className="text-muted-foreground text-xs">
                        Sent {formatDate(entryOf(rows[0]).row.sent_at)} · {rows.length} class
                        {rows.length === 1 ? '' : 'es'}
                      </p>
                    </div>
                    {rows[0].kind === 'proof' && rows[0].proof.order_status === 'cancelled' && (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">
                        Order cancelled
                      </span>
                    )}
                  </div>
                  <div className="divide-y">
                    {rows.map((entry) =>
                      entry.kind === 'proof' ? (
                        <ClassRow
                          key={entryOf(entry).key}
                          proof={entry.proof}
                          onOpen={() => open(entry.proof)}
                        />
                      ) : (
                        <CorrectionRow
                          key={entryOf(entry).key}
                          line={entry.line}
                          onOpen={() => setFixingKey(correctionKey(entry.line))}
                        />
                      )
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
      <CorrectionStudentsDialog line={fixing} onClose={() => setFixingKey(null)} />
    </div>
  );
}
