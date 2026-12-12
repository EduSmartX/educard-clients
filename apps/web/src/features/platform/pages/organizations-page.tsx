import { useMemo, useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  List,
  MessageSquareWarning,
  School,
  SlidersHorizontal,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import {
  BOARD_AFFILIATIONS,
  ORGANIZATION_APPROVAL_STATUS_OPTIONS,
  ORGANIZATION_TYPES,
  type PlatformOrganizationRow,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ROUTES } from '@/constants/app-config';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import {
  CONSOLE_CARD,
  CONSOLE_SECONDARY_BUTTON,
  ConsoleHeader,
  ConsolePagination,
  ConsoleTable,
  FilterSelect,
  LabeledSwitch,
  RowActions,
  SearchField,
  SegmentedToggle,
  StatCard,
  ToneBadge,
  type ConsoleColumn,
} from '../components/console';
import { AssignAgentDialog } from '../components/organization/assign-agent-dialog';
import {
  OrganizationDecisionDialog,
  type OrganizationDecision,
} from '../components/organization/decision-dialog';
import { SchoolAvatar, SchoolStatusPill } from '../components/organization/school-badges';
import { SchoolGrid } from '../components/organization/school-grid';
import {
  useActiveAgents,
  useListFilters,
  useLocations,
  useOrganizations,
  usePlatformDashboard,
  useTerritories,
} from '../hooks';
import { formatNumber, territoryOptions } from '../utils/platform-format';

const FILTER_DEFAULTS = {
  status: '',
  state: '',
  city: '',
  territory: '',
  agent: '',
  organization_type: '',
  board_affiliation: '',
  unassigned: '',
  include_inactive: '',
};
// Filters kept behind "More filters" to leave the bar to the common ones.
const MORE_FILTERS = ['state', 'city', 'organization_type', 'board_affiliation'] as const;

type ViewMode = 'list' | 'grid';

export default function OrganizationsPage() {
  const navigate = useNavigate();
  const { isEducardAdmin } = useRole();
  const list = useListFilters(FILTER_DEFAULTS, 10);
  const { filters } = list;
  const { data, isLoading, isFetching } = useOrganizations(list.params);
  const { data: summary, isLoading: summaryLoading } = usePlatformDashboard();
  const { data: locations = [] } = useLocations();
  const { data: territories = [] } = useTerritories();
  const { data: agents } = useActiveAgents(isEducardAdmin);
  const [view, setView] = useState<ViewMode>('list');
  const [deciding, setDeciding] = useState<{
    school: PlatformOrganizationRow;
    decision: OrganizationDecision;
  } | null>(null);
  const [assigning, setAssigning] = useState<PlatformOrganizationRow | null>(null);
  const onSearch = useDebouncedCallback((value: string) => list.setSearch(value), 350);

  const cities = useMemo(() => {
    const chosen = locations.find((location) => location.state === filters.state);
    const all = chosen ? chosen.cities : locations.flatMap((location) => location.cities);
    return [...new Set(all)].sort((a, b) => a.localeCompare(b));
  }, [locations, filters.state]);

  const openSchool = (row: PlatformOrganizationRow) =>
    navigate(generatePath(ROUTES.PLATFORM.ORGANIZATION, { id: row.public_id }));
  /** Quick filters from the stat cards: one at a time, clicking again clears it. */
  const toggleQuickFilter = (key: 'status' | 'unassigned', value: string) =>
    list.setFilters({
      status: key === 'status' && filters.status !== value ? value : '',
      unassigned: key === 'unassigned' && filters.unassigned !== value ? value : '',
    });

  const renderActions = (row: PlatformOrganizationRow) => (
    <RowActions
      label={`Actions for ${row.name}`}
      onEdit={() => openSchool(row)}
      actions={[
        { label: 'Open school', icon: ExternalLink, onSelect: () => openSchool(row) },
        {
          label: 'Agent & territory',
          icon: UserCog,
          onSelect: () => setAssigning(row),
          hidden: !isEducardAdmin,
        },
        {
          label: 'Approve',
          icon: CheckCircle2,
          onSelect: () => setDeciding({ school: row, decision: 'approve' }),
          hidden: !isEducardAdmin || row.approval_status === 'approved',
        },
        {
          label: 'Reject',
          icon: XCircle,
          destructive: true,
          onSelect: () => setDeciding({ school: row, decision: 'reject' }),
          hidden: !isEducardAdmin || row.approval_status === 'rejected',
        },
      ]}
    />
  );

  const columns: ConsoleColumn<PlatformOrganizationRow>[] = [
    {
      key: 'school',
      header: 'School',
      cell: (row) => (
        <div className="flex min-w-[200px] items-center gap-2.5">
          <SchoolAvatar name={row.name} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{row.name}</p>
            <p className="text-3xs truncate text-slate-500">
              {[row.city, row.state].filter(Boolean).join(', ') || 'No address'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'territory',
      header: 'Territory',
      cell: (row) => row.territory?.name ?? <span className="text-slate-400">—</span>,
    },
    {
      key: 'agent',
      header: 'Assigned agent',
      cell: (row) =>
        row.assigned_agent ? (
          row.assigned_agent.full_name
        ) : (
          <ToneBadge tone="amber">Unassigned</ToneBadge>
        ),
    },
    {
      key: 'people',
      header: 'Students / Teachers',
      cell: (row) => (
        <div>
          <p>
            {formatNumber(row.student_count)} / {formatNumber(row.teacher_count)}
          </p>
          {row.approx_student_count ? (
            <p className="text-3xs text-slate-400">
              ~{formatNumber(row.approx_student_count)} declared
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <SchoolStatusPill school={row} />
          {row.open_feedback_count > 0 && (
            <span className="text-3xs font-medium text-rose-600">
              {formatNumber(row.open_feedback_count)} open tickets
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'w-20',
      cell: renderActions,
    },
  ];

  const moreFilterCount = MORE_FILTERS.filter((key) => filters[key]).length;
  const organizations = summary?.organizations;
  const rows = data?.data ?? [];
  const loadingRows = isLoading || (isFetching && !data);
  const emptyMessage = 'No schools match these filters';

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
          title="Schools Management"
          icon={School}
          description={
            isEducardAdmin
              ? 'Approve registrations, assign agents and territories, and see how each school is doing.'
              : 'The schools you and your team look after.'
          }
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={School}
          title="Total schools"
          value={formatNumber(organizations?.total ?? 0)}
          meta={`${formatNumber(organizations?.approved ?? 0)} approved · ${formatNumber(organizations?.pending ?? 0)} pending`}
          isLoading={summaryLoading}
          active={!filters.status && !filters.unassigned}
          onClick={() => list.setFilters({ status: '', unassigned: '' })}
        />
        <StatCard
          icon={AlertTriangle}
          tone="amber"
          title="Pending approval"
          value={formatNumber(organizations?.pending ?? 0)}
          meta="Requires review"
          badge={{ label: 'Pending', tone: 'amber', icon: <AlertTriangle className="h-3 w-3" /> }}
          isLoading={summaryLoading}
          active={filters.status === 'pending'}
          onClick={() => toggleQuickFilter('status', 'pending')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="emerald"
          title="Active schools"
          value={formatNumber(organizations?.approved ?? 0)}
          meta={`Across ${formatNumber(organizations?.territories ?? 0)} territories`}
          isLoading={summaryLoading}
          active={filters.status === 'approved'}
          onClick={() => toggleQuickFilter('status', 'approved')}
        />
        {isEducardAdmin ? (
          <StatCard
            icon={Users}
            tone="violet"
            title="Unassigned agent"
            value={formatNumber(organizations?.without_agent ?? 0)}
            meta="Pending allocation"
            badge={{ label: 'Agent', tone: 'violet', icon: <AlertTriangle className="h-3 w-3" /> }}
            isLoading={summaryLoading}
            active={filters.unassigned === 'true'}
            onClick={() => toggleQuickFilter('unassigned', 'true')}
          />
        ) : (
          <StatCard
            icon={MessageSquareWarning}
            tone="rose"
            title="Open complaints"
            value={formatNumber(summary?.feedback.complaints_open ?? 0)}
            meta="Across your schools"
            isLoading={summaryLoading}
            onClick={() => navigate(`${ROUTES.PLATFORM.FEEDBACK}?feedback_type=complaint`)}
          />
        )}
      </div>

      <section className={cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4')}>
        {/* One wrapping row: the view controls move to their own line only when space runs out. */}
        <div className="mb-[15px] flex flex-wrap items-center gap-[9px]">
          <div className="flex w-full flex-col gap-[9px] sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <SearchField
              placeholder="Search schools by name or city..."
              defaultValue={list.search}
              onSearch={(value) => onSearch.schedule(value)}
            />
            <FilterSelect
              allLabel="All territories"
              options={territoryOptions(territories)}
              value={filters.territory}
              onChange={(value) => list.setFilter('territory', value)}
            />
            <FilterSelect
              allLabel="Status: All"
              options={ORGANIZATION_APPROVAL_STATUS_OPTIONS}
              value={filters.status}
              onChange={(value) => list.setFilter('status', value)}
            />
            {isEducardAdmin && (
              <FilterSelect
                allLabel="Agent: All"
                options={(agents?.data ?? []).map((agent) => ({
                  value: agent.public_id,
                  label: agent.full_name,
                }))}
                value={filters.agent}
                onChange={(value) => list.setFilter('agent', value)}
              />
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
                <FilterSelect
                  className="w-full"
                  allLabel="All school types"
                  options={ORGANIZATION_TYPES}
                  value={filters.organization_type}
                  onChange={(value) => list.setFilter('organization_type', value)}
                />
                <FilterSelect
                  className="w-full"
                  allLabel="All boards"
                  options={BOARD_AFFILIATIONS}
                  value={filters.board_affiliation}
                  onChange={(value) => list.setFilter('board_affiliation', value)}
                />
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
          <div className="ml-auto flex items-center gap-4">
            <SegmentedToggle
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'grid', label: 'Grid', icon: LayoutGrid },
                { value: 'list', label: 'List', icon: List },
              ]}
            />
            <LabeledSwitch
              id="show-inactive-schools"
              label="Show inactive"
              checked={filters.include_inactive === 'true'}
              onChange={(checked) => list.setFilter('include_inactive', checked ? 'true' : '')}
            />
          </div>
        </div>

        {view === 'list' ? (
          <ConsoleTable
            columns={columns}
            rows={rows}
            isLoading={loadingRows}
            getRowKey={(row) => row.public_id}
            onRowClick={openSchool}
            emptyMessage={emptyMessage}
            itemLabel="schools"
            pagination={data?.pagination}
            onPageChange={list.setPage}
            onPageSizeChange={list.setPageSize}
          />
        ) : (
          <>
            <SchoolGrid
              rows={rows}
              isLoading={loadingRows}
              emptyMessage={emptyMessage}
              onOpen={openSchool}
              renderActions={renderActions}
            />
            {data?.pagination && !loadingRows && (
              <ConsolePagination
                pagination={data.pagination}
                shown={rows.length}
                itemLabel="schools"
                onPageChange={list.setPage}
                onPageSizeChange={list.setPageSize}
              />
            )}
          </>
        )}
      </section>

      <OrganizationDecisionDialog
        organization={deciding?.school ?? null}
        decision={deciding?.decision ?? 'approve'}
        onClose={() => setDeciding(null)}
      />
      {assigning && (
        <AssignAgentDialog
          open
          onOpenChange={(open) => !open && setAssigning(null)}
          organizationId={assigning.public_id}
          organizationName={assigning.name}
          current={assigning.assigned_agent}
          currentTerritory={assigning.territory?.public_id ?? ''}
        />
      )}
    </div>
  );
}
