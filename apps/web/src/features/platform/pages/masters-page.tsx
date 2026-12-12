import { useMemo, useState } from 'react';
import { generatePath, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Database,
  GraduationCap,
  LayoutGrid,
  List,
  Network,
  Plus,
  Printer,
  type LucideIcon,
} from 'lucide-react';
import type { MasterRecord, MasterTableSchema } from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import type { ListParams } from '../api';
import {
  CONSOLE_CARD,
  ConsoleButton as Button,
  ConsoleHeader,
  ConsolePagination,
  ConsoleTable,
  EmptyState,
  FilterSelect,
  InfoNote,
  LabeledSwitch,
  SearchField,
  SectionCard,
  SegmentedToggle,
  StatCard,
  toneForIndex,
  type Tone,
} from '../components/console';
import { MasterCardGrid } from '../components/masters/master-card-grid';
import { buildMasterColumns, masterRecordName } from '../components/masters/master-columns';
import { MasterGroupSection } from '../components/masters/master-group-section';
import { masterIcon } from '../components/masters/master-icons';
import { MasterUsageDialog } from '../components/masters/master-usage-dialog';
import {
  useDeleteMasterRecord,
  useLocalList,
  useMasterRecords,
  useMasterTables,
  useRestoreMasterRecord,
} from '../hooks';
import { formatNumber, plural } from '../utils/platform-format';

const PAGE_SIZE = 10;

type ViewMode = 'list' | 'grid';

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
] as const;

function MasterRecords({ table }: Readonly<{ table: MasterTableSchema }>) {
  const navigate = useNavigate();
  const list = useLocalList(PAGE_SIZE);
  const [showArchived, setShowArchived] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [view, setView] = useState<ViewMode>('list');
  const [deleting, setDeleting] = useState<MasterRecord | null>(null);
  const [usageOf, setUsageOf] = useState<MasterRecord | null>(null);

  const itemLabel = table.item_label;
  const itemsLabel = table.label.toLowerCase();
  const filterFields = table.fields.filter((field) => table.filter_fields.includes(field.name));
  const groupField = table.group_by
    ? table.fields.find((field) => field.name === table.group_by)
    : undefined;
  // The Grid view layers a grouped master by its category; others get one card grid.
  const isLayered = view === 'grid' && !!groupField;
  const baseParams: ListParams = {
    ...filters,
    search: list.search,
    include_deleted: showArchived ? 'true' : undefined,
  };

  const { data, isLoading } = useMasterRecords(isLayered ? undefined : table.key, {
    ...baseParams,
    page: list.page,
    page_size: list.pageSize,
  });
  const remove = useDeleteMasterRecord(table.key);
  const restore = useRestoreMasterRecord(table.key);

  const openForm = (row?: MasterRecord) =>
    navigate(
      row
        ? generatePath(ROUTES.PLATFORM.MASTER_RECORD, {
            masterKey: table.key,
            recordId: row.public_id,
          })
        : generatePath(ROUTES.PLATFORM.MASTER_NEW, { masterKey: table.key })
    );
  const actions = {
    onEdit: (row: MasterRecord) => openForm(row),
    onDelete: (row: MasterRecord) => setDeleting(row),
    onRestore: (row: MasterRecord) => restore.mutate(row.public_id),
    onViewUsage: (row: MasterRecord) => setUsageOf(row),
  };
  const columns = buildMasterColumns(table, actions);
  const openRecord = (row: MasterRecord) => !row.is_deleted && openForm(row);
  // A selected category narrows the layered view to that one group.
  const groupChoices = groupField
    ? groupField.choices
        .map((choice, index) => ({ ...choice, tone: toneForIndex(index) }))
        .filter((choice) => !filters[groupField.name] || filters[groupField.name] === choice.value)
    : [];
  // Remount groups when the shared filters change so each one goes back to page 1.
  const groupsKey = JSON.stringify(baseParams);
  const rows = data?.data ?? [];
  const emptyMessage = `No ${itemsLabel} match these filters`;

  let records;
  if (isLayered && groupField) {
    records = (
      <div className="space-y-3">
        {groupChoices.map((choice) => (
          <MasterGroupSection
            key={`${groupsKey}-${choice.value}`}
            table={table}
            groupField={groupField.name}
            value={choice.value}
            label={choice.label}
            tone={choice.tone}
            params={baseParams}
            actions={actions}
            itemLabel="items"
            onOpen={openRecord}
          />
        ))}
      </div>
    );
  } else if (view === 'grid') {
    records = (
      <>
        <MasterCardGrid
          table={table}
          rows={rows}
          actions={actions}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onOpen={openRecord}
        />
        {data?.pagination && (
          <ConsolePagination
            pagination={data.pagination}
            shown={rows.length}
            itemLabel="items"
            onPageChange={list.setPage}
          />
        )}
      </>
    );
  } else {
    records = (
      <ConsoleTable
        columns={columns}
        rows={rows}
        isLoading={isLoading}
        getRowKey={(row) => row.public_id}
        onRowClick={openRecord}
        rowClassName={(row) => (row.is_deleted ? 'bg-slate-50/60' : undefined)}
        emptyMessage={emptyMessage}
        itemLabel="items"
        pagination={data?.pagination}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    );
  }

  return (
    <SectionCard
      title={table.label}
      description={table.description}
      action={
        <>
          {table.allow_delete && (
            <LabeledSwitch
              id="show-archived"
              label="Show inactive / hidden"
              checked={showArchived}
              onChange={(checked) => {
                setShowArchived(checked);
                list.resetPage();
              }}
            />
          )}
          {table.allow_create && (
            <Button onClick={() => openForm()}>
              <Plus aria-hidden /> Add New {itemLabel}
            </Button>
          )}
        </>
      }
    >
      <div className="mb-[15px] flex flex-wrap items-center gap-[9px]">
        <SearchField
          key={table.key}
          placeholder={`Filter ${itemsLabel} by name or code...`}
          onSearch={list.onSearch}
        />
        {filterFields.map((field) => (
          <FilterSelect
            key={field.name}
            allLabel={`All ${plural(field.label)}`}
            options={field.choices}
            value={filters[field.name] ?? ''}
            onChange={(value) => {
              setFilters((current) => ({ ...current, [field.name]: value }));
              list.resetPage();
            }}
          />
        ))}
        <SegmentedToggle label="View" value={view} onChange={setView} options={VIEW_OPTIONS} />
      </div>

      {records}

      {table.allow_delete && (
        <InfoNote className="mt-1">
          Archiving hides {itemsLabel} from future dropdowns; historical records that use them are
          preserved.
        </InfoNote>
      )}

      <DeleteConfirmationDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        itemName={deleting ? masterRecordName(table, deleting) : ''}
        isSoftDelete
        isDeleting={remove.isPending}
        onConfirm={() =>
          deleting && remove.mutate(deleting.public_id, { onSuccess: () => setDeleting(null) })
        }
      />
      <MasterUsageDialog
        table={table}
        record={usageOf}
        onOpenChange={(open) => !open && setUsageOf(null)}
      />
    </SectionCard>
  );
}

/** The four headline cards; each one sums its masters and opens the first on click. */
interface SummaryCard {
  title: string;
  icon: LucideIcon;
  tone: Tone;
  keys: string[];
  /** Words after the number; Subjects instead shows "Total · N Active". */
  meta?: string;
}

const SUMMARY_CARDS: SummaryCard[] = [
  { title: 'Subjects', icon: BookOpen, tone: 'violet', keys: ['subjects'] },
  {
    title: 'Classes & Grades',
    icon: GraduationCap,
    tone: 'teal',
    keys: ['classes'],
    meta: 'Configured',
  },
  { title: 'Departments', icon: Network, tone: 'blue', keys: ['departments'], meta: 'Divisions' },
  {
    title: 'Store & Print Profiles',
    icon: Printer,
    tone: 'amber',
    keys: ['store-settings', 'card-print-profiles'],
    meta: 'Configurations',
  },
];

// Directory order; groups the API adds later go last.
const GROUP_ORDER = ['Academic', 'Organization', 'Store', 'EduCard'];

// Each directory group's colour: the marker beside its heading and its items' icons.
const GROUP_COLOURS: Record<string, { dot: string; icon: string }> = {
  Academic: { dot: 'bg-violet-500', icon: 'text-violet-500' },
  Organization: { dot: 'bg-sky-500', icon: 'text-sky-500' },
  Store: { dot: 'bg-amber-500', icon: 'text-amber-500' },
  EduCard: { dot: 'bg-teal-500', icon: 'text-teal-500' },
};
const GROUP_FALLBACK = { dot: 'bg-slate-400', icon: 'text-slate-500' };

export default function MastersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: tables = [], isLoading } = useMasterTables();
  const selectedKey = searchParams.get('master') ?? tables[0]?.key;
  const selected = tables.find((table) => table.key === selectedKey) ?? tables[0];
  const select = (key: string) => setSearchParams({ master: key }, { replace: true });

  const groups = useMemo(() => {
    const byGroup = new Map<string, MasterTableSchema[]>();
    tables.forEach((table) =>
      byGroup.set(table.group, [...(byGroup.get(table.group) ?? []), table])
    );
    const rank = (group: string) => {
      const index = GROUP_ORDER.indexOf(group);
      return index < 0 ? GROUP_ORDER.length : index;
    };
    return [...byGroup.entries()].sort(([a], [b]) => rank(a) - rank(b));
  }, [tables]);

  const summaries = SUMMARY_CARDS.map((card) => {
    const items = tables.filter((table) => card.keys.includes(table.key));
    const sum = (key: 'total' | 'active' | 'archived') =>
      items.reduce((total, table) => total + table.counts[key], 0);
    return {
      ...card,
      items,
      total: sum('total'),
      active: sum('active'),
      archived: sum('archived'),
    };
  }).filter((card) => isLoading || card.items.length > 0);

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Master Data Management"
        icon={Database}
        description="Configure global parameters, dropdowns, and taxonomies across the EduCard ecosystem."
      />

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {summaries.map((card) => (
          <StatCard
            key={card.title}
            icon={card.icon}
            tone={card.tone}
            title={card.title}
            isLoading={isLoading}
            // With a meta: the active count; without: the total, active and archived.
            value={formatNumber(card.meta ? card.active : card.total)}
            meta={card.meta ?? `Total · ${formatNumber(card.active)} Active`}
            badge={
              !card.meta && card.archived
                ? { label: `${formatNumber(card.archived)} Archived`, tone: 'violet' }
                : undefined
            }
            active={card.keys.includes(selected?.key ?? '')}
            onClick={card.items[0] ? () => select(card.items[0].key) : undefined}
          />
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-[9px]" />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[205px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)]">
          <nav aria-label="Master tables" className={cn(CONSOLE_CARD, 'p-[18px]')}>
            <h2 className="mb-4 text-sm font-semibold text-slate-900">
              Directories &amp; Taxonomies
            </h2>
            {groups.map(([group, items], index) => (
              <div key={group}>
                <p
                  className={cn(
                    'text-3xs mb-2 flex items-center gap-1.5 font-semibold tracking-[0.05em] text-slate-500 uppercase',
                    index > 0 && 'mt-4'
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      (GROUP_COLOURS[group] ?? GROUP_FALLBACK).dot
                    )}
                    aria-hidden
                  />
                  {group}
                </p>
                {items.map((table) => {
                  const Icon = masterIcon(table.key);
                  const isSelected = table.key === selected?.key;
                  return (
                    <button
                      key={table.key}
                      type="button"
                      aria-current={isSelected ? 'page' : undefined}
                      onClick={() => select(table.key)}
                      className={cn(
                        'flex h-8 w-full items-center gap-2 rounded-[5px] px-2 text-left text-xs transition-colors',
                        isSelected
                          ? 'bg-[linear-gradient(90deg,#f3efff,#f0fdfa)] font-semibold text-violet-700 shadow-[inset_2px_0_0_#7c3aed]'
                          : 'text-slate-900 hover:bg-[#faf8ff]'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-3.5 w-3.5 flex-shrink-0',
                          isSelected
                            ? 'text-violet-700'
                            : (GROUP_COLOURS[group] ?? GROUP_FALLBACK).icon
                        )}
                        aria-hidden
                      />
                      <span className="flex-1 truncate">{table.label}</span>
                      {isSelected && (
                        <span className="text-3xs rounded-full bg-[#e9ddff] px-[7px] py-[3px] leading-none text-violet-700">
                          {formatNumber(table.counts.total)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
          {selected ? (
            <MasterRecords key={selected.key} table={selected} />
          ) : (
            <EmptyState icon={Database} title="No master tables available" />
          )}
        </div>
      )}
    </div>
  );
}
