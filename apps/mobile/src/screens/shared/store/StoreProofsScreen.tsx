/**
 * ID Card Approvals - the designed ID cards EduCard sent for the school to approve, after
 * any student details EduCard asked the school to fix first.
 * The school admin sees every class; a class teacher sees the classes they teach.
 */

import {
  formatDate,
  type IdCardProofSummary,
  type ProofStatus,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  Award,
  ChevronRight,
  ClipboardCheck,
  IdCard,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { SegmentedSelector } from '@/components/ui';
import { useIdCardCorrections, useProofs } from '@/features/store';
import { IdCardCorrectionsPanel } from '@/features/store/components/IdCardCorrectionsPanel';
import { ProofStatusPill } from '@/features/store/components/ProofStatusPill';
import { StoreHeader } from '@/features/store/components/StoreHeader';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';

type Filter = 'waiting' | 'all';

const FILTERS = [
  { value: 'waiting' as const, label: 'Waiting for me' },
  { value: 'all' as const, label: 'All' },
];

/** An ID card, a ticked clipboard and a badge: the empty state's picture. */
function ApprovalArt() {
  return (
    <View style={styles.art}>
      <View style={[styles.artTile, styles.artCard]}>
        <IdCard size={34} color="#0d9488" />
      </View>
      <View style={[styles.artTile, styles.artClip]}>
        <ClipboardCheck size={34} color="#2563eb" />
      </View>
      <View style={styles.artBadge}>
        <Award size={18} color="#fff" />
      </View>
    </View>
  );
}

/** "You approved" / "You asked for changes", or nothing when you have not decided. */
function MyDecision({
  decision,
}: Readonly<{ decision: IdCardProofSummary['my_decision'] }>) {
  if (decision === 'approved') {
    return <Text style={styles.mine}>You approved</Text>;
  }
  if (decision === 'changes_requested') {
    return <Text style={styles.mineChanges}>You asked for changes</Text>;
  }
  return null;
}

/**
 * "Waiting for me" lists only proofs this user can still answer, like the web list. A
 * failed load is not "nothing to approve".
 */
export default function StoreProofsScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('waiting');
  const status: ProofStatus | undefined =
    filter === 'waiting' ? 'sent' : undefined;
  const { data, isLoading, isError, isRefetching, refetch } = useProofs(status);
  const correctionsQuery = useIdCardCorrections();
  const corrections = correctionsQuery.data ?? [];
  const proofs = (data?.data ?? []).filter(
    proof =>
      proof.status !== 'superseded' &&
      (filter !== 'waiting' || (proof.can_decide && !proof.my_decision)),
  );

  const renderProof = ({ item }: { item: IdCardProofSummary }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate('StoreProofReview', { proofId: item.public_id })
      }
      accessibilityRole="button"
      accessibilityLabel={`${item.class_name}, ${item.status_label}`}
    >
      <View style={styles.cardTop}>
        <View style={styles.flex}>
          <Text style={styles.title}>
            {item.class_name || item.product_name}
          </Text>
          <Text style={styles.product} numberOfLines={1}>
            {item.product_name}
          </Text>
        </View>
        <ChevronRight size={20} color="#9ca3af" />
      </View>
      <View style={styles.metaRow}>
        <ProofStatusPill
          status={item.status}
          label={item.status_label}
          size="sm"
          cancelled={item.order_status === 'cancelled'}
        />
        <MyDecision decision={item.my_decision} />
      </View>
      <Text style={styles.meta}>
        {item.student_count} student{item.student_count === 1 ? '' : 's'} ·
        version {item.version} · sent {formatDate(item.sent_at)}
      </Text>
      <Text style={styles.meta}>Order {item.order_number}</Text>
    </TouchableOpacity>
  );

  // Proofs and EduCard's change requests load separately: each shows its own loading and
  // failure, so one failing never hides the other.
  const proofsFailed = isError && !data;
  const correctionsFailed = correctionsQuery.isError && !correctionsQuery.data;
  const refreshAll = () => {
    void refetch();
    void correctionsQuery.refetch();
  };
  const header = (
    <>
      {correctionsFailed ? (
        <ErrorState
          message="Could not load EduCard's change requests"
          onRetry={() => void correctionsQuery.refetch()}
        />
      ) : null}
      {proofsFailed ? (
        <ErrorState
          message="Could not load the ID card proofs"
          onRetry={() => void refetch()}
        />
      ) : null}
      <IdCardCorrectionsPanel lines={corrections} />
    </>
  );

  // The full-screen loader shows only while nothing can be shown yet; loaded corrections
  // stay visible while proofs (re)load, e.g. after changing the filter.
  const nothingYet = proofs.length === 0 && corrections.length === 0;
  let content: ReactNode;
  if ((isLoading || correctionsQuery.isLoading) && nothingYet) {
    content = <LoadingState color="#7c3aed" />;
  } else if (proofsFailed && corrections.length === 0) {
    content = (
      <ErrorState
        message="Could not load the ID card proofs"
        onRetry={refreshAll}
      />
    );
  } else if (
    proofs.length === 0 &&
    corrections.length === 0 &&
    !correctionsFailed
  ) {
    content = (
      <EmptyState
        icon={<ApprovalArt />}
        title={filter === 'waiting' ? 'All caught up!' : undefined}
        message={
          filter === 'waiting'
            ? 'Nothing waiting for approval'
            : 'No ID card proofs yet'
        }
        subMessage="When EduCard sends designed ID cards for your classes, they will appear here for review."
        hint={
          filter === 'waiting'
            ? "View past approvals in the 'All' tab"
            : undefined
        }
        action={
          filter === 'waiting'
            ? { label: 'View all ID cards', onPress: () => setFilter('all') }
            : undefined
        }
      />
    );
  } else {
    content = (
      <FlatList
        data={proofs}
        ListHeaderComponent={header}
        ListFooterComponent={
          isLoading ? (
            <ActivityIndicator style={styles.footer} color="#7c3aed" />
          ) : null
        }
        keyExtractor={item => item.public_id}
        renderItem={renderProof}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || correctionsQuery.isRefetching}
            onRefresh={refreshAll}
          />
        }
      />
    );
  }

  return (
    <View style={layoutStyles.container}>
      <StoreHeader
        title="ID Card Approvals"
        subtitle="Check and approve your classes' cards"
      />
      <View style={styles.filters}>
        <SegmentedSelector
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { width: 96, height: 96 },
  artTile: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  artCard: { left: 4, top: 26, transform: [{ rotate: '-8deg' }] },
  artClip: { right: 4, top: 12, transform: [{ rotate: '6deg' }] },
  artBadge: {
    position: 'absolute',
    right: 0,
    bottom: 4,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f59e0b',
    borderWidth: 2,
    borderColor: '#fff',
  },
  filters: { paddingHorizontal: 16, paddingTop: 12 },
  list: { padding: 16, gap: 12 },
  footer: { paddingVertical: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    gap: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  product: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mine: { fontSize: 13, fontWeight: '600', color: '#16a34a' },
  mineChanges: { fontSize: 13, fontWeight: '600', color: '#dc2626' },
  meta: { fontSize: 13, color: '#4b5563' },
});
