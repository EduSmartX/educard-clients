/**
 * Display pieces of the Manage Leave Balances screen: header, person selector, balance
 * cards with pagination, and the overview / list content.
 */
import { Colors, getRoleGradient } from '@educard/shared';
import {
  Plus,
  Pencil,
  Trash2,
  User as UserIcon,
  Users,
  Briefcase,
  PieChart,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  type LucideIcon,
} from 'lucide-react-native';
import type { Dispatch, SetStateAction } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import {
  DonutChart,
  BarChart,
  ChartLegend,
  type BarDatum,
  type ChartSegment,
} from '@/components/charts';
import { FormDropdown } from '@/components/forms';
import type { LeaveBalance } from '@/features/leave';
import { LinearGradient } from '@/lib/linear-gradient';

import { styles } from './manage-balances-styles';
import {
  balanceName,
  type SelectOption,
  type UserRoleTab,
} from './use-manage-balances';

const adminGradient = getRoleGradient('admin');

export function BalancesHeader({
  topInset,
  showAdd,
  onBack,
  onAdd,
}: Readonly<{
  topInset: number;
  showAdd: boolean;
  onBack: () => void;
  onAdd: () => void;
}>) {
  return (
    <LinearGradient
      colors={adminGradient}
      style={[styles.header, { paddingTop: topInset + 12 }]}
    >
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.headerIconBtn} onPress={onBack}>
          <ChevronLeft size={22} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Manage Leave Balances</Text>
          <Text style={styles.headerSubtitle}>
            Assign and track leave balances
          </Text>
        </View>
        {showAdd && (
          <TouchableOpacity style={styles.headerAddBtn} onPress={onAdd}>
            <Plus size={16} color="#ffffff" />
            <Text style={styles.headerAddText}>Add</Text>
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );
}

function RoleTabButton({
  label,
  icon: Icon,
  active,
  onPress,
}: Readonly<{
  label: string;
  icon: LucideIcon;
  active: boolean;
  onPress: () => void;
}>) {
  return (
    <TouchableOpacity
      style={[styles.roleTab, active && styles.roleTabActive]}
      onPress={onPress}
    >
      <Icon size={16} color={active ? Colors.primary[600] : Colors.gray[500]} />
      <Text style={[styles.roleTabText, active && styles.roleTabTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function UserSelector({
  userRoleTab,
  onSelectTab,
  classOptions,
  selectedClass,
  onSelectClass,
  classesLoading,
  userOptions,
  selectedUserId,
  onSelectUser,
  usersLoading,
}: Readonly<{
  userRoleTab: UserRoleTab;
  onSelectTab: (tab: UserRoleTab) => void;
  classOptions: SelectOption[];
  selectedClass: string;
  onSelectClass: (value: string) => void;
  classesLoading: boolean;
  userOptions: SelectOption[];
  selectedUserId: string;
  onSelectUser: (value: string) => void;
  usersLoading: boolean;
}>) {
  const isStudent = userRoleTab === 'student';
  const needsClass = isStudent && !selectedClass;
  return (
    <View style={styles.selectBox}>
      <View style={styles.roleTabs}>
        <RoleTabButton
          label="Staff"
          icon={Briefcase}
          active={userRoleTab === 'staff'}
          onPress={() => onSelectTab('staff')}
        />
        <RoleTabButton
          label="Students"
          icon={Users}
          active={isStudent}
          onPress={() => onSelectTab('student')}
        />
      </View>

      {isStudent && (
        <FormDropdown
          label="Select Class"
          placeholder="First select a class"
          options={classOptions}
          value={selectedClass}
          onChange={onSelectClass}
          loading={classesLoading}
        />
      )}

      <FormDropdown
        label={
          userRoleTab === 'staff' ? 'Select Staff Member' : 'Select Student'
        }
        placeholder={needsClass ? 'First select a class' : 'Select a person'}
        options={userOptions}
        value={selectedUserId}
        onChange={onSelectUser}
        loading={usersLoading}
        disabled={needsClass}
      />
    </View>
  );
}

function BalanceCard({
  balance: b,
  onEdit,
  onDelete,
}: Readonly<{
  balance: LeaveBalance;
  onEdit: (b: LeaveBalance) => void;
  onDelete: (b: LeaveBalance) => void;
}>) {
  const allocated = Number(b.total_allocated);
  const carried = Number(b.carried_forward);
  const used = Number(b.used);
  const pending = Number(b.pending);
  const available = Number(b.available);
  const capacity = allocated + carried || 1;
  const usedPct = Math.min(100, (used / capacity) * 100);
  const pendingPct = Math.min(100 - usedPct, (pending / capacity) * 100);
  return (
    <View style={styles.balanceCard}>
      <View style={styles.balanceTop}>
        <View style={styles.balanceNameWrap}>
          <Text style={styles.balanceName} numberOfLines={1}>
            {balanceName(b)}
          </Text>
          <Text style={styles.balanceMeta}>
            {available} of {allocated + carried} days left
          </Text>
        </View>
        <View style={styles.balanceActions}>
          <TouchableOpacity onPress={() => onEdit(b)} hitSlop={styles.hitSlop}>
            <Pencil size={18} color={Colors.primary[600]} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onDelete(b)}
            hitSlop={styles.hitSlop}
          >
            <Trash2 size={18} color={Colors.danger[600]} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressUsed, { width: `${usedPct}%` }]} />
        <View style={[styles.progressPending, { width: `${pendingPct}%` }]} />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{allocated}</Text>
          <Text style={styles.statLabel}>Allocated</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statValueRed}>{used}</Text>
          <Text style={styles.statLabel}>Used</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statValueGreen}>{carried}</Text>
          <Text style={styles.statLabel}>Carried</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statValueBlue}>{available}</Text>
          <Text style={styles.statLabel}>Available</Text>
        </View>
      </View>
    </View>
  );
}

function BalancesPagination({
  page,
  totalPages,
  setPage,
}: Readonly<{
  page: number;
  totalPages: number;
  setPage: Dispatch<SetStateAction<number>>;
}>) {
  const isFirst = page <= 1;
  const isLast = page >= totalPages;
  return (
    <View style={styles.pagination}>
      <TouchableOpacity
        style={[styles.pageBtn, isFirst && styles.pageBtnDisabled]}
        disabled={isFirst}
        onPress={() => setPage(p => Math.max(1, p - 1))}
      >
        <ChevronLeft
          size={18}
          color={isFirst ? Colors.gray[400] : Colors.primary[600]}
        />
      </TouchableOpacity>
      <Text style={styles.pageText}>
        Page {page} of {totalPages}
      </Text>
      <TouchableOpacity
        style={[styles.pageBtn, isLast && styles.pageBtnDisabled]}
        disabled={isLast}
        onPress={() => setPage(p => Math.min(totalPages, p + 1))}
      >
        <ChevronRight
          size={18}
          color={isLast ? Colors.gray[400] : Colors.primary[600]}
        />
      </TouchableOpacity>
    </View>
  );
}

export function BalancesContent({
  hasUser,
  isLoading,
  hasBalances,
  chartSegments,
  chartTotal,
  barData,
  filteredCount,
  expanded,
  onToggleExpanded,
  search,
  onSearch,
  pagedBalances,
  onEdit,
  onDelete,
  page,
  totalPages,
  setPage,
}: Readonly<{
  hasUser: boolean;
  isLoading: boolean;
  hasBalances: boolean;
  chartSegments: ChartSegment[];
  chartTotal: number;
  barData: BarDatum[];
  filteredCount: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  search: string;
  onSearch: (value: string) => void;
  pagedBalances: LeaveBalance[];
  onEdit: (b: LeaveBalance) => void;
  onDelete: (b: LeaveBalance) => void;
  page: number;
  totalPages: number;
  setPage: Dispatch<SetStateAction<number>>;
}>) {
  if (!hasUser) {
    return (
      <View style={styles.hintBox}>
        <UserIcon size={28} color={Colors.gray[300]} />
        <Text style={styles.hintText}>
          Select a person to view and manage their balances.
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
        <Text style={styles.loadingText}>Loading leave balances...</Text>
      </View>
    );
  }

  if (!hasBalances) {
    return (
      <View style={styles.emptyCard}>
        <View style={styles.emptyIconWrap}>
          <PieChart size={30} color={Colors.primary[500]} />
        </View>
        <Text style={styles.emptyTitle}>No leave balances yet</Text>
        <Text style={styles.emptyText}>
          This person has no leave balances allocated. Tap “Add” in the
          top-right to allocate leave.
        </Text>
      </View>
    );
  }

  return (
    <>
      {/* Overview: totals donut + per-leave bar */}
      <View style={styles.overviewCard}>
        <Text style={styles.overviewTitle}>Leave Overview</Text>
        <View style={styles.overviewBody}>
          <DonutChart
            data={chartSegments}
            centerValue={chartTotal}
            centerLabel="Total days"
          />
          <ChartLegend data={chartSegments} showValues style={styles.legend} />
        </View>

        {barData.length > 0 && (
          <View style={styles.barSection}>
            <Text style={styles.barTitle}>Available days by leave</Text>
            <BarChart data={barData} height={140} />
          </View>
        )}
      </View>

      {/* Collapsible balances */}
      <TouchableOpacity
        style={styles.collapseHeader}
        onPress={onToggleExpanded}
        activeOpacity={0.7}
      >
        <Text style={styles.listTitle}>Leave Balances ({filteredCount})</Text>
        {expanded ? (
          <ChevronUp size={20} color={Colors.gray[500]} />
        ) : (
          <ChevronDown size={20} color={Colors.gray[500]} />
        )}
      </TouchableOpacity>

      {expanded && (
        <>
          {/* Search */}
          <View style={styles.searchBox}>
            <Search size={16} color={Colors.gray[400]} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={onSearch}
              placeholder="Search leave type..."
              placeholderTextColor={Colors.gray[400]}
            />
          </View>

          {pagedBalances.map(b => (
            <BalanceCard
              key={b.public_id}
              balance={b}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}

          {totalPages > 1 && (
            <BalancesPagination
              page={page}
              totalPages={totalPages}
              setPage={setPage}
            />
          )}
        </>
      )}
    </>
  );
}
