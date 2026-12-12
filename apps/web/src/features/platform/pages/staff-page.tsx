import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Mail,
  Pencil,
  Power,
  ShieldCheck,
  UserCog,
  UserPlus,
  UserX,
  Wrench,
  Users,
} from 'lucide-react';
import type { EducardStaff } from '@educard/shared';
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
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import {
  CONSOLE_CARD,
  ConsoleButton as Button,
  ConsoleHeader,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleTable,
  FilterSelect,
  RowActions,
  SearchField,
  StatCard,
  StatusPill,
  ToneBadge,
  type ConsoleColumn,
  type Tone,
} from '../components/console';
import { StaffAvatar } from '../components/staff/staff-avatar';
import {
  useListFilters,
  useMasterRecords,
  useResendStaffInvite,
  useResetStaffPassword,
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
};
const DASH = <span className="text-slate-400">—</span>;
const COUNT_ONLY = { page_size: 1 };
const ROLE_TONES: Record<string, Tone> = {
  educard_admin: 'violet',
  educard_agent: 'blue',
  educard_engineer: 'amber',
};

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

function StaffStatus({ staff }: Readonly<{ staff: EducardStaff }>) {
  if (!staff.is_active) {
    return <StatusPill tone="slate">Inactive</StatusPill>;
  }
  if (staff.invite_pending) {
    return <StatusPill tone="amber">Invite sent</StatusPill>;
  }
  return <StatusPill tone="emerald">Active</StatusPill>;
}

/** Admins manage every staff member; an agent supervisor sees their team read-only. */
export default function StaffPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isEducardAdmin } = useRole();
  const list = useListFilters(FILTER_DEFAULTS, 10);
  const { filters } = list;
  const { data, isLoading, isFetching } = useStaff(list.params);
  // Designations are an admin-only master; agents filter by territory and supervisor only.
  const { data: designations } = useMasterRecords(
    isEducardAdmin ? 'educard-designations' : undefined,
    { page_size: 100 }
  );
  const { data: territories = [] } = useTerritories();
  const { data: everyone } = useStaff({ is_active: 'true', page_size: 100 });
  const totals = {
    all: useStaff(COUNT_ONLY),
    agents: useStaff({ ...COUNT_ONLY, role: 'educard_agent' }),
    engineers: useStaff({ ...COUNT_ONLY, role: 'educard_engineer' }, isEducardAdmin),
    admins: useStaff({ ...COUNT_ONLY, role: 'educard_admin' }, isEducardAdmin),
    inactive: useStaff({ ...COUNT_ONLY, is_active: 'false' }),
  };
  const setActive = useSetStaffActive();
  const resendInvite = useResendStaffInvite();
  const [resetting, setResetting] = useState<EducardStaff | null>(null);
  const onSearch = useDebouncedCallback((value: string) => list.setSearch(value), 350);

  const supervisors = (everyone?.data ?? []).filter((person) => person.direct_report_count > 0);
  const openStaff = (row: EducardStaff) =>
    navigate(generatePath(ROUTES.PLATFORM.STAFF_MEMBER, { id: row.public_id }));
  const count = (query: (typeof totals)['all']) => formatNumber(query.data?.pagination.count ?? 0);
  /** Stat cards act as quick filters: one at a time, clicking again clears it. */
  const quickFilter = (key: 'role' | 'is_active', value: string) =>
    list.setFilters({
      role: key === 'role' && filters.role !== value ? value : '',
      is_active: key === 'is_active' && filters.is_active !== value ? value : '',
    });

  const columns: ConsoleColumn<EducardStaff>[] = [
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
          <ToneBadge tone={ROLE_TONES[row.role] ?? 'blue'}>{row.role_label}</ToneBadge>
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
    { key: 'status', header: 'Status', cell: (row) => <StaffStatus staff={row} /> },
  ];

  if (isEducardAdmin) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      headerClassName: 'w-20',
      cell: (row) => (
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
              hidden: row.public_id === user?.public_id,
            },
          ]}
        />
      ),
    });
  }

  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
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
      </div>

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
          onClick={() => list.setFilters({ role: '', is_active: '' })}
        />
        <StatCard
          icon={UserCog}
          tone="blue"
          title="Agents"
          value={count(totals.agents)}
          meta="Look after schools"
          isLoading={totals.agents.isLoading}
          active={filters.role === 'educard_agent'}
          onClick={() => quickFilter('role', 'educard_agent')}
        />
        {isEducardAdmin && (
          <StatCard
            icon={Wrench}
            tone="amber"
            title="Engineers"
            value={count(totals.engineers)}
            meta="Fix assigned complaints"
            isLoading={totals.engineers.isLoading}
            active={filters.role === 'educard_engineer'}
            onClick={() => quickFilter('role', 'educard_engineer')}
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
            active={filters.role === 'educard_admin'}
            onClick={() => quickFilter('role', 'educard_admin')}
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

      <section className={cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4')}>
        <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:flex-wrap sm:items-center">
          <SearchField
            placeholder="Search name, email, code, territory..."
            defaultValue={list.search}
            onSearch={(value) => onSearch.schedule(value)}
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
        </div>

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
      </section>

      <ResetPasswordDialog staff={resetting} onClose={() => setResetting(null)} />
    </div>
  );
}
