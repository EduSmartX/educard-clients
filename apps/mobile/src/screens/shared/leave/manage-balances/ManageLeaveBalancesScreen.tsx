import { Colors } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { View, Text, Switch, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SharedStackNavigation } from '@/navigation/types';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';

import { BalancesContent, BalancesHeader, UserSelector } from './BalancesParts';
import { LeaveBalanceFormModal } from './LeaveBalanceFormModal';
import { styles } from './manage-balances-styles';
import { useManageBalances } from './use-manage-balances';

export default function ManageLeaveBalancesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<SharedStackNavigation>();
  const state = useManageBalances();
  const { manageOwn, effectiveUserId } = state;

  const handleBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  const renderHeader = (withAdd: boolean) => (
    <BalancesHeader
      topInset={insets.top}
      showAdd={withAdd && !!effectiveUserId}
      onBack={handleBack}
      onAdd={state.handleAdd}
    />
  );

  if (state.contextLoading) {
    return (
      <View style={styles.container}>
        {renderHeader(false)}
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.primary[600]} />
          <Text style={styles.loadingText}>Loading permissions...</Text>
        </View>
      </View>
    );
  }

  if (!state.hasPermission) {
    return (
      <View style={styles.container}>
        {renderHeader(false)}
        <View style={styles.centerBox}>
          <Text style={styles.permTitle}>No access</Text>
          <Text style={styles.permText}>
            You don&apos;t have permission to manage leave balances. This is
            available to admins, supervisors, and class teachers.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader(true)}
      <KeyboardAwareScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Manage own balance toggle */}
        <View style={styles.toggleRow}>
          <View style={styles.toggleLeft}>
            <Text style={styles.toggleTitle}>Manage my own balance</Text>
            <Text style={styles.toggleSub}>
              Turn off to manage a team member
            </Text>
          </View>
          <Switch
            value={manageOwn}
            onValueChange={state.toggleManageOwn}
            trackColor={{ false: Colors.gray[300], true: Colors.primary[200] }}
            thumbColor={manageOwn ? Colors.primary[500] : Colors.gray[400]}
          />
        </View>

        {/* User selection */}
        {!manageOwn && (
          <UserSelector
            userRoleTab={state.userRoleTab}
            onSelectTab={state.selectTab}
            classOptions={state.classOptions}
            selectedClass={state.selectedClass}
            onSelectClass={state.selectClass}
            classesLoading={state.classesLoading}
            userOptions={state.userOptions}
            selectedUserId={state.selectedUserId}
            onSelectUser={state.setSelectedUserId}
            usersLoading={state.usersLoading}
          />
        )}

        {/* Balances */}
        <BalancesContent
          hasUser={!!effectiveUserId}
          isLoading={state.balancesLoading}
          hasBalances={state.balances.length > 0}
          chartSegments={state.chartSegments}
          chartTotal={state.chartTotal}
          barData={state.barData}
          filteredCount={state.filteredBalances.length}
          expanded={state.balancesExpanded}
          onToggleExpanded={() => state.setBalancesExpanded(e => !e)}
          search={state.search}
          onSearch={state.setSearch}
          pagedBalances={state.pagedBalances}
          onEdit={state.handleEdit}
          onDelete={state.handleDelete}
          page={state.page}
          totalPages={state.totalPages}
          setPage={state.setPage}
        />
      </KeyboardAwareScrollView>

      <LeaveBalanceFormModal
        visible={state.modalOpen}
        mode={state.modalMode}
        balance={state.editBalance}
        availableAllocations={state.availableAllocations}
        userId={effectiveUserId}
        onClose={() => state.setModalOpen(false)}
      />
    </View>
  );
}
