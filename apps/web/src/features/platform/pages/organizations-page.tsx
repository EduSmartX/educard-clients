import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  List,
  MessageSquareWarning,
  School,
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
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { NameAvatar, SchoolStatusPill } from '../components/common';
import {
  ConsoleHeader,
  ConsolePagination,
  ConsoleTable,
  FilterSelect,
  LabeledSwitch,
  ListCard,
  LocationFilters,
  MoreFilters,
  RowActions,
  SearchField,
  SegmentedToggle,
  StatCard,
  ToneBadge,
  type ConsoleColumn,
} from '../components/console';
import {
  AssignAgentDialog,
  OrganizationDecisionDialog,
  type OrganizationDecision,
} from '../components/organization/organization-dialogs';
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
// The stat cards filter on one of these at a time.
const QUICK_FILTERS: ('status' | 'unassigned')[] = ['status', 'unassigned'];
const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
] as const;

type ViewMode = 'list' | 'grid';

/** The list view's columns; the page adds the actions column. */
const SCHOOL_COLUMNS: ConsoleColumn<PlatformOrganizationRow>[] = [
  {
    key: 'school',
    header: 'School',
    cell: (row) => (
      <div className="flex min-w-[200px] items-center gap-2.5">
        <NameAvatar name={row.name} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{row.name}</p>
          <p className="text-3xs truncate text-slate-500">
            {[row.school_code, [row.city, row.state].filter(Boolean).join(', ')]
              .filter(Boolean)
              .join(' · ') || 'No address'}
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
];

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

  const openSchool = (row: PlatformOrganizationRow) =>
    navigate(generatePath(ROUTES.PLATFORM.ORGANIZATION, { id: row.public_id }));
  const quickFilter = (key: 'status' | 'unassigned', value: string) =>
    list.toggleFilter(key, value, QUICK_FILTERS);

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
    ...SCHOOL_COLUMNS,
    { key: 'actions', header: 'Actions', headerClassName: 'w-20', cell: renderActions },
  ];

  const organizations = summary?.organizations;
  const rows = data?.data ?? [];
  const loadingRows = isLoading || (isFetching && !data);
  const emptyMessage = 'No schools match these filters';

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Schools Management"
        icon={School}
        description={
          isEducardAdmin
            ? 'Approve registrations, assign agents and territories, and see how each school is doing.'
            : 'The schools you and your team look after.'
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={School}
          title="Total schools"
          value={formatNumber(organizations?.total ?? 0)}
          meta={`${formatNumber(organizations?.approved ?? 0)} approved · ${formatNumber(organizations?.pending ?? 0)} pending`}
          isLoading={summaryLoading}
          active={!filters.status && !filters.unassigned}
          onClick={() => list.clearFilters(QUICK_FILTERS)}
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
          onClick={() => quickFilter('status', 'pending')}
        />
        <StatCard
          icon={CheckCircle2}
          tone="emerald"
          title="Active schools"
          value={formatNumber(organizations?.approved ?? 0)}
          meta={`Across ${formatNumber(organizations?.territories ?? 0)} territories`}
          isLoading={summaryLoading}
          active={filters.status === 'approved'}
          onClick={() => quickFilter('status', 'approved')}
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
            onClick={() => quickFilter('unassigned', 'true')}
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

      <ListCard
        toolbar={
          <>
            <SearchField
              placeholder="Search by school name or School ID..."
              defaultValue={list.search}
              onSearch={list.onSearch}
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
            </MoreFilters>
            <div className="flex items-center gap-4 sm:ml-auto">
              <SegmentedToggle
                label="View"
                value={view}
                onChange={setView}
                options={VIEW_OPTIONS}
              />
              <LabeledSwitch
                id="show-inactive-schools"
                label="Show inactive"
                checked={filters.include_inactive === 'true'}
                onChange={(checked) => list.setFilter('include_inactive', checked ? 'true' : '')}
              />
            </div>
          </>
        }
      >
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
      </ListCard>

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
