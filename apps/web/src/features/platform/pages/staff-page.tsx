import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Mail,
  Pencil,
  Power,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  UserX,
  Wrench,
  Users,
} from 'lucide-react';
import {
  STAFF_DESIGNATION_MASTER,
  staffAttention,
  USER_ROLES,
  type EducardStaff,
} from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ROUTES } from '@/constants/app-config';
import { useAuth } from '@/hooks/use-auth';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { StaffAvatar, StaffRoleBadge } from '../components/common';
import {
  ConsoleButton as Button,
  ConsoleHeader,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleTable,
  FilterSelect,
  ListCard,
  RowActions,
  SearchField,
  StatCard,
  StatusPill,
  ToneBadge,
  type ConsoleColumn,
} from '../components/console';
import {
  useDeleteStaff,
  useListFilters,
  useMasterRecords,
  useResendStaffInvite,
  useResetStaffPassword,
  useRestoreStaff,
  useSetStaffActive,
  useStaff,
  useTerritories,
} from '../hooks';
import { formatNumber, formatRelative, territoryOptions } from '../utils/platform-format';
import { MIN_PASSWORD_LENGTH } from '../utils/staff-schema';

const FILTER_DEFAULTS = {
  role: '',
  designation: '',
  territory: '',
  supervisor: '',
  is_active: '',
  // 'true' lists deleted staff (admins), to view or restore them.
  is_deleted: '',
};
const DELETED_OPTIONS = [{ value: 'true', label: 'Deleted staff' }];
const DASH = <span className="text-slate-400">—</span>;
const COUNT_ONLY = { page_size: 1 };
// The stat cards filter on one of these at a time.
const QUICK_FILTERS: ('role' | 'is_active')[] = ['role', 'is_active'];

function ResetPasswordDialog({
  staff,
  onClose,
}: Readonly<{ staff: EducardStaff | null; onClose: () => void }>) {
  const [password, setPassword] = useState('');
  const reset = useResetStaffPassword();
  const tooShort = password.length < MIN_PASSWORD_LENGTH;
  const close = () => {
    setPassword('');
    onClose();
  };

  return (
    <Dialog open={!!staff} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Reset password</DialogTitle>
          <DialogDescription className="text-xs">
            {staff?.full_name} must change it at their next login.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reset-password">New temporary password</Label>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p className="text-3xs text-slate-500">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={tooShort || reset.isPending}
            onClick={() =>
              staff && reset.mutate({ id: staff.public_id, password }, { onSuccess: close })
            }
          >
            Reset password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The table's columns; admins also get an actions column (see StaffPage). */
const STAFF_COLUMNS: ConsoleColumn<EducardStaff>[] = [
  {
    key: 'name',
    header: 'Staff member',
    cell: (row) => (
      <div className="flex min-w-[200px] items-center gap-2.5">
        <StaffAvatar name={row.full_name} photoUrl={row.photo_url} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{row.full_name}</p>
          <p className="text-3xs truncate font-mono text-slate-500">
            {row.profile?.employee_code ?? '—'}
          </p>
        </div>
      </div>
    ),
  },
  {
    key: 'role',
    header: 'Role',
    cell: (row) => (
      <div className="flex flex-col items-start gap-1">
        <StaffRoleBadge role={row.role} label={row.role_label} />
        {row.profile?.designation && (
          <span className="text-3xs text-slate-500">{row.profile.designation.name}</span>
        )}
      </div>
    ),
  },
  {
    key: 'territories',
    header: 'Territories',
    cell: (row) => {
      const names = row.profile?.territories.map((territory) => territory.name) ?? [];
      if (names.length === 0) {
        return DASH;
      }
      return (
        <div className="flex max-w-[220px] flex-wrap gap-1">
          {names.slice(0, 3).map((name) => (
            <ToneBadge key={name} tone="teal">
              {name}
            </ToneBadge>
          ))}
          {names.length > 3 && <ToneBadge>+{names.length - 3}</ToneBadge>}
        </div>
      );
    },
  },
  {
    key: 'supervisor',
    header: 'Supervisor',
    cell: (row) => (
      <div>
        <p>{row.supervisor?.full_name ?? DASH}</p>
        {row.direct_report_count > 0 && (
          <p className="text-3xs text-slate-500">
            {formatNumber(row.direct_report_count)} direct reports
          </p>
        )}
      </div>
    ),
  },
  {
    key: 'schools',
    header: 'Schools',
    cell: (row) => formatNumber(row.assigned_organization_count),
  },
  {
    key: 'contact',
    header: 'Contact',
    cell: (row) => (
      <div className="min-w-0">
        <p className="truncate">{row.email}</p>
        <p className="text-3xs text-slate-500">{row.phone || '—'}</p>
      </div>
    ),
  },
  {
    key: 'login',
    header: 'Last login',
    cell: (row) => (row.last_login ? formatRelative(row.last_login) : DASH),
  },
  {
    key: 'status',
    header: 'Status',
    // Only what needs attention (deleted, inactive, invite pending); active is the norm.
    cell: (row) => {
      const status = staffAttention(row, 'Invite pending');
      return status ? <StatusPill tone={status.tone}>{status.label}</StatusPill> : DASH;
    },
  },
];

/**
 * Admins manage every staff member; an agent supervisor sees their team read-only.
 * Designations are an admin-only master, so agents filter by territory and supervisor
 * only. The delete dialog stays open while deleting, and on failure so it can be retried.
 */
export default function StaffPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isEducardAdmin } = useRole();
  const list = useListFilters(FILTER_DEFAULTS, 10);
  const { filters } = list;
  const { data, isLoading, isFetching } = useStaff(list.params);
  const { data: designations } = useMasterRecords(
    isEducardAdmin ? STAFF_DESIGNATION_MASTER : undefined,
    { page_size: 100 }
  );
  const { data: territories = [] } = useTerritories();
  const { data: everyone } = useStaff({ is_active: 'true', page_size: 100 });
  const totals = {
    all: useStaff(COUNT_ONLY),
    agents: useStaff({ ...COUNT_ONLY, role: USER_ROLES.EDUCARD_AGENT }),
    engineers: useStaff({ ...COUNT_ONLY, role: USER_ROLES.EDUCARD_ENGINEER }, isEducardAdmin),
    admins: useStaff({ ...COUNT_ONLY, role: USER_ROLES.EDUCARD_ADMIN }, isEducardAdmin),
    inactive: useStaff({ ...COUNT_ONLY, is_active: 'false' }),
  };
  const setActive = useSetStaffActive();
  const resendInvite = useResendStaffInvite();
  const removeStaff = useDeleteStaff();
  const restoreStaff = useRestoreStaff();
  const [resetting, setResetting] = useState<EducardStaff | null>(null);
  const [deleting, setDeleting] = useState<EducardStaff | null>(null);

  const supervisors = (everyone?.data ?? []).filter((person) => person.direct_report_count > 0);
  const openStaff = (row: EducardStaff) =>
    navigate(generatePath(ROUTES.PLATFORM.STAFF_MEMBER, { id: row.public_id }));
  const count = (query: (typeof totals)['all']) => formatNumber(query.data?.pagination.count ?? 0);
  const quickFilter = (key: 'role' | 'is_active', value: string) =>
    list.toggleFilter(key, value, QUICK_FILTERS);

  const isSelf = (row: EducardStaff) => row.public_id === user?.public_id;
  // A deleted staff member can only be viewed or restored.
  const renderActions = (row: EducardStaff) =>
    row.is_deleted ? (
      <RowActions
        label={`Actions for ${row.full_name}`}
        onEdit={() => openStaff(row)}
        actions={[
          {
            label: 'Restore',
            icon: RotateCcw,
            onSelect: () => restoreStaff.mutate(row.public_id),
          },
        ]}
      />
    ) : (
      <RowActions
        label={`Actions for ${row.full_name}`}
        onEdit={() => openStaff(row)}
        actions={[
          { label: 'Edit', icon: Pencil, onSelect: () => openStaff(row) },
          {
            label: 'Resend invite',
            icon: Mail,
            onSelect: () => resendInvite.mutate(row.public_id),
            hidden: !row.invite_pending || !row.is_active,
          },
          { label: 'Reset password', icon: KeyRound, onSelect: () => setResetting(row) },
          {
            label: row.is_active ? 'Deactivate' : 'Activate',
            icon: Power,
            destructive: row.is_active,
            onSelect: () => setActive.mutate({ id: row.public_id, active: !row.is_active }),
            hidden: isSelf(row),
          },
          {
            label: 'Delete',
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(row),
            hidden: isSelf(row),
          },
        ]}
      />
    );
  const columns: ConsoleColumn<EducardStaff>[] = isEducardAdmin
    ? [
        ...STAFF_COLUMNS,
        { key: 'actions', header: 'Actions', headerClassName: 'w-20', cell: renderActions },
      ]
    : STAFF_COLUMNS;

  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title={isEducardAdmin ? 'EduCard Staff' : 'My Team'}
        icon={UserCog}
        description={
          isEducardAdmin
            ? 'Admins and agents of the EduCard company. A supervisor also sees the schools of everyone in their team.'
            : 'Everyone who reports to you, directly or through someone else. Their schools appear in your lists too.'
        }
      >
        {isEducardAdmin && (
          <Button onClick={() => navigate(ROUTES.PLATFORM.STAFF_NEW)}>
            <UserPlus aria-hidden /> Add staff
          </Button>
        )}
      </ConsoleHeader>

      <div
        className={cn(
          'mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2',
          isEducardAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        )}
      >
        <StatCard
          icon={Users}
          title={isEducardAdmin ? 'All staff' : 'My team'}
          value={count(totals.all)}
          meta={isEducardAdmin ? 'Admins, agents and engineers' : 'Admins and agents'}
          isLoading={totals.all.isLoading}
          active={!filters.role && !filters.is_active}
          onClick={() => list.clearFilters(QUICK_FILTERS)}
        />
        <StatCard
          icon={UserCog}
          tone="blue"
          title="Agents"
          value={count(totals.agents)}
          meta="Look after schools"
          isLoading={totals.agents.isLoading}
          active={filters.role === USER_ROLES.EDUCARD_AGENT}
          onClick={() => quickFilter('role', USER_ROLES.EDUCARD_AGENT)}
        />
        {isEducardAdmin && (
          <StatCard
            icon={Wrench}
            tone="amber"
            title="Engineers"
            value={count(totals.engineers)}
            meta="Fix assigned complaints"
            isLoading={totals.engineers.isLoading}
            active={filters.role === USER_ROLES.EDUCARD_ENGINEER}
            onClick={() => quickFilter('role', USER_ROLES.EDUCARD_ENGINEER)}
          />
        )}
        {isEducardAdmin && (
          <StatCard
            icon={ShieldCheck}
            tone="violet"
            title="Admins"
            value={count(totals.admins)}
            meta="Full console access"
            isLoading={totals.admins.isLoading}
            active={filters.role === USER_ROLES.EDUCARD_ADMIN}
            onClick={() => quickFilter('role', USER_ROLES.EDUCARD_ADMIN)}
          />
        )}
        <StatCard
          icon={UserX}
          tone="rose"
          title="Inactive"
          value={count(totals.inactive)}
          meta="Cannot sign in"
          isLoading={totals.inactive.isLoading}
          active={filters.is_active === 'false'}
          onClick={() => quickFilter('is_active', 'false')}
        />
      </div>

      <ListCard
        toolbar={
          <>
            <SearchField
              placeholder="Search name, email, code, territory..."
              value={list.search}
              onSearch={list.onSearch}
            />
            {isEducardAdmin && (
              <FilterSelect
                allLabel="Role: All"
                options={[
                  { value: 'educard_agent', label: 'Agents' },
                  { value: 'educard_engineer', label: 'Engineers' },
                  { value: 'educard_admin', label: 'Admins' },
                ]}
                value={filters.role}
                onChange={(value) => list.setFilter('role', value)}
              />
            )}
            {isEducardAdmin && (
              <FilterSelect
                allLabel="All designations"
                options={(designations?.data ?? []).map((row) => ({
                  value: row.public_id,
                  label: String(row.name),
                }))}
                value={filters.designation}
                onChange={(value) => list.setFilter('designation', value)}
              />
            )}
            <FilterSelect
              allLabel="All territories"
              options={territoryOptions(territories)}
              value={filters.territory}
              onChange={(value) => list.setFilter('territory', value)}
            />
            <FilterSelect
              allLabel="Supervisor: Anyone"
              options={supervisors.map((person) => ({
                value: person.public_id,
                label: person.full_name,
              }))}
              value={filters.supervisor}
              onChange={(value) => list.setFilter('supervisor', value)}
            />
            <FilterSelect
              allLabel="Status: All"
              options={[
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
              value={filters.is_active}
              onChange={(value) => list.setFilter('is_active', value)}
            />
            {isEducardAdmin && (
              <FilterSelect
                allLabel="Current staff"
                options={DELETED_OPTIONS}
                value={filters.is_deleted}
                onChange={(value) => list.setFilter('is_deleted', value)}
              />
            )}
          </>
        }
      >
        <ConsoleTable
          columns={columns}
          rows={rows}
          isLoading={isLoading || (isFetching && !data)}
          getRowKey={(row) => row.public_id}
          onRowClick={isEducardAdmin ? openStaff : undefined}
          emptyMessage={
            isEducardAdmin ? 'No staff match these filters.' : 'No one reports to you yet.'
          }
          itemLabel="staff"
          pagination={data?.pagination}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </ListCard>

      <ResetPasswordDialog staff={resetting} onClose={() => setResetting(null)} />
      <DeleteConfirmationDialog
        open={!!deleting}
        onOpenChange={(open) => !open && !removeStaff.isPending && setDeleting(null)}
        keepOpenOnConfirm
        title="Delete staff member"
        itemName={deleting?.full_name ?? ''}
        description={`${deleting?.full_name ?? ''} can no longer sign in. You can restore them from Deleted staff.`}
        isSoftDelete
        isDeleting={removeStaff.isPending}
        onConfirm={() =>
          deleting && removeStaff.mutate(deleting.public_id, { onSuccess: () => setDeleting(null) })
        }
      />
    </div>
  );
}
