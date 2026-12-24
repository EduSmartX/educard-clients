import { Colors, type LeaveUserGroup, type Student } from '@educard/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import type { BarDatum } from '@/components/charts';
import { QUERY_KEYS } from '@/constants/config';
import { useClasses } from '@/features/classes';
import {
  useTeacherManagementContext,
  useUserLeaveBalances,
  useUserLeaveAllocations,
  useDeleteLeaveBalance,
  type LeaveBalance,
} from '@/features/leave';
import { getStudents } from '@/features/students/api/students-api';
import { useManageableUsers } from '@/hooks/use-manageable-users';
import { useAuthStore } from '@/lib/auth-store';
import { isAdminRole } from '@/utils/role-utils';

export type UserRoleTab = LeaveUserGroup;
export type SelectOption = { value: string; label: string };
type ClassesData = ReturnType<typeof useClasses>['data'];
type TeacherContext = ReturnType<typeof useTeacherManagementContext>['data'];
type StaffUser = NonNullable<
  ReturnType<typeof useManageableUsers>['data']
>[number];

const PAGE_SIZE = 8;

function shortLabel(name: string) {
  return name.length > 8 ? `${name.slice(0, 8)}…` : name;
}

export function balanceName(b: LeaveBalance): string {
  return b.leave_allocation.display_name || b.leave_allocation.leave_type_name;
}

function filterBalances(balances: LeaveBalance[], search: string) {
  const q = search.trim().toLowerCase();
  if (!q) return balances;
  return balances.filter(
    b =>
      b.leave_allocation.leave_type_name.toLowerCase().includes(q) ||
      (b.leave_allocation.display_name ?? '').toLowerCase().includes(q),
  );
}

function buildClassOptions(
  isAdmin: boolean,
  classesData: ClassesData,
  context: TeacherContext,
): SelectOption[] {
  if (isAdmin) {
    return (classesData?.classes ?? []).map(c => ({
      value: c.public_id,
      label: `${c.class_master?.name ?? ''} ${c.name}`.trim(),
    }));
  }
  return (context?.class_teacher_for ?? []).map(c => ({
    value: c.public_id,
    label: c.class_master ? `${c.class_master} ${c.name}` : c.name,
  }));
}

function buildUserOptions(
  userRoleTab: UserRoleTab,
  staff: StaffUser[],
  students: Student[],
): SelectOption[] {
  if (userRoleTab === 'staff') {
    return staff.map(u => ({ value: u.public_id, label: u.full_name }));
  }
  return students.map((s: Student) => ({
    value: s.user_info.public_id,
    label: `${s.full_name} (${s.roll_number})`,
  }));
}

/**
 * Who is being managed, their balances with chart and page data, and the add / edit /
 * delete actions for the Manage Leave Balances screen. As on the web it starts on managing
 * another person (manageOwn switches to the user's own balance); students are chosen by
 * class, from all classes for admins and from their own for teachers.
 */
export function useManageBalances() {
  const role = useAuthStore(s => s.user?.role);
  const currentUserId = useAuthStore(s => s.user?.public_id);
  const isAdmin = isAdminRole(role);

  const { data: context, isLoading: contextLoading } =
    useTeacherManagementContext(!isAdmin);
  const hasPermission = isAdmin || !!context?.can_manage_balances;

  const [manageOwn, setManageOwn] = useState(false);
  const [userRoleTab, setUserRoleTab] = useState<UserRoleTab>('staff');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [search, setSearch] = useState('');

  const effectiveUserId = manageOwn ? currentUserId : selectedUserId;
  const isStaffTab = !manageOwn && userRoleTab === 'staff';
  const isStudentTab = !manageOwn && userRoleTab === 'student';

  const { data: staff = [], isLoading: staffLoading } = useManageableUsers(
    'staff',
    isStaffTab,
  );

  const { data: classesData, isLoading: classesLoading } = useClasses({
    page_size: 100,
  });
  const { data: classStudentsResp, isLoading: studentsLoading } = useQuery({
    queryKey: QUERY_KEYS.leaveClassStudents(selectedClass),
    queryFn: () =>
      getStudents({
        class_id: selectedClass,
        page_size: 100,
        embed_images: false,
      }),
    enabled: isStudentTab && !!selectedClass,
  });
  const students = useMemo(
    () => classStudentsResp?.data ?? [],
    [classStudentsResp],
  );

  const { data: balancesResp, isLoading: balancesLoading } =
    useUserLeaveBalances(effectiveUserId);
  const { data: allocations = [] } = useUserLeaveAllocations(effectiveUserId);
  const deleteMutation = useDeleteLeaveBalance();

  const balances = useMemo(
    () => balancesResp?.data?.balances ?? [],
    [balancesResp],
  );

  const availableAllocations = useMemo(() => {
    const allocatedIds = new Set(
      balances.map(b => b.leave_allocation.public_id),
    );
    return allocations.filter(a => !allocatedIds.has(a.public_id));
  }, [balances, allocations]);

  const totals = useMemo(
    () =>
      balances.reduce(
        (acc, b) => ({
          available: acc.available + Number(b.available),
          used: acc.used + Number(b.used),
          pending: acc.pending + Number(b.pending),
        }),
        { available: 0, used: 0, pending: 0 },
      ),
    [balances],
  );

  const chartSegments = useMemo(
    () => [
      { label: 'Available', value: totals.available, color: '#22c55e' },
      { label: 'Used', value: totals.used, color: '#ef4444' },
      { label: 'Pending', value: totals.pending, color: '#f59e0b' },
    ],
    [totals],
  );
  const chartTotal = totals.available + totals.used + totals.pending;

  const barData: BarDatum[] = useMemo(
    () =>
      balances.map(b => ({
        label: shortLabel(balanceName(b)),
        value: Number(b.available),
        color: Colors.primary[500],
      })),
    [balances],
  );

  const filteredBalances = useMemo(
    () => filterBalances(balances, search),
    [balances, search],
  );

  const [page, setPage] = useState(1);
  const totalPages = Math.max(
    1,
    Math.ceil(filteredBalances.length / PAGE_SIZE),
  );
  const pagedBalances = useMemo(
    () => filteredBalances.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredBalances, page],
  );
  useEffect(() => {
    setPage(1);
  }, [search, effectiveUserId]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editBalance, setEditBalance] = useState<LeaveBalance | null>(null);
  const [balancesExpanded, setBalancesExpanded] = useState(false);

  const classOptions = useMemo(
    () => buildClassOptions(isAdmin, classesData, context),
    [isAdmin, classesData, context],
  );

  const userOptions = useMemo(
    () => buildUserOptions(userRoleTab, staff, students),
    [userRoleTab, staff, students],
  );

  const handleAdd = () => {
    setModalMode('add');
    setEditBalance(null);
    setModalOpen(true);
  };

  const handleEdit = (b: LeaveBalance) => {
    setModalMode('edit');
    setEditBalance(b);
    setModalOpen(true);
  };

  const handleDelete = (b: LeaveBalance) => {
    Alert.alert('Delete Leave Balance', `Remove "${balanceName(b)}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(b.public_id),
      },
    ]);
  };

  const toggleManageOwn = (value: boolean) => {
    setManageOwn(value);
    setSelectedUserId('');
    setSelectedClass('');
  };

  const selectTab = (tab: UserRoleTab) => {
    setUserRoleTab(tab);
    setSelectedUserId('');
    setSelectedClass('');
  };

  const selectClass = (value: string) => {
    setSelectedClass(value);
    setSelectedUserId('');
  };

  return {
    contextLoading,
    hasPermission,
    manageOwn,
    toggleManageOwn,
    userRoleTab,
    selectTab,
    classOptions,
    selectedClass,
    selectClass,
    classesLoading,
    userOptions,
    selectedUserId,
    setSelectedUserId,
    usersLoading: userRoleTab === 'staff' ? staffLoading : studentsLoading,
    effectiveUserId,
    balances,
    balancesLoading,
    availableAllocations,
    chartSegments,
    chartTotal,
    barData,
    filteredBalances,
    balancesExpanded,
    setBalancesExpanded,
    search,
    setSearch,
    pagedBalances,
    page,
    totalPages,
    setPage,
    modalOpen,
    setModalOpen,
    modalMode,
    editBalance,
    handleAdd,
    handleEdit,
    handleDelete,
  };
}
