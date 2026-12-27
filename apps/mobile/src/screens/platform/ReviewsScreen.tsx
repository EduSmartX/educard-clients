/**
 * Review moderation for EduCard admins (#265): reviews start pending, and only the ones an
 * admin approves appear on the public home page. Ratings without text cannot be approved;
 * hiding keeps a review here but off the public pages.
 */

import {
  formatRelative,
  type PlatformReview,
  type PlatformReviewStatus,
  type PlatformTone,
} from '@educard/shared';
import { Star } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  PlatformListScreen,
  ToneBadge,
  useApproveReview,
  useHideReview,
  useReviewPages,
  useReviewSummary,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';

const STATUSES: {
  value: PlatformReviewStatus;
  label: string;
  tone: PlatformTone;
}[] = [
  { value: 'pending', label: 'Pending', tone: 'amber' },
  { value: 'approved', label: 'Approved', tone: 'emerald' },
  { value: 'hidden', label: 'Hidden', tone: 'slate' },
];

const STATUS_BY_VALUE = Object.fromEntries(
  STATUSES.map(status => [status.value, status]),
);

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', gap: 2 },
  centered: { alignItems: 'center' },
  italic: { fontStyle: 'italic' },
});

function Stars({ rating }: Readonly<{ rating: number }>) {
  return (
    <View style={styles.stars} accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(value => (
        <Star
          key={value}
          size={14}
          color={value <= rating ? '#fbbf24' : '#cbd5e1'}
          fill={value <= rating ? '#fbbf24' : 'transparent'}
        />
      ))}
    </View>
  );
}

function ReviewRow({
  review,
  busy,
  onApprove,
  onHide,
}: Readonly<{
  review: PlatformReview;
  busy: boolean;
  onApprove: () => void;
  onHide: () => void;
}>) {
  const status = STATUS_BY_VALUE[review.status];
  const hasText = !!review.review.trim();
  return (
    <View style={platformStyles.card}>
      <View style={[platformStyles.badges, styles.centered]}>
        <Stars rating={review.rating} />
        <ToneBadge
          tone={status?.tone ?? 'slate'}
          label={status?.label ?? review.status}
        />
      </View>
      {hasText ? (
        <Text style={platformStyles.body}>{review.review}</Text>
      ) : (
        <Text style={[platformStyles.meta, styles.italic]}>
          Rating only, no text
        </Text>
      )}
      <Text style={platformStyles.meta} numberOfLines={1}>
        {review.user_name} · {review.user_role} · {review.organization_name}
      </Text>
      <Text style={platformStyles.meta} numberOfLines={1}>
        {review.moderated_by_name && review.moderated_at
          ? `${status?.label ?? ''} by ${
              review.moderated_by_name
            } · ${formatRelative(review.moderated_at)}`
          : `Submitted ${formatRelative(review.created_at)}`}
      </Text>
      <View style={platformStyles.actions}>
        {review.status !== 'approved' && (
          <TouchableOpacity
            style={[
              platformStyles.button,
              (busy || !hasText) && platformStyles.disabled,
            ]}
            disabled={busy || !hasText}
            onPress={onApprove}
            accessibilityRole="button"
          >
            <Text style={platformStyles.buttonText}>Approve</Text>
          </TouchableOpacity>
        )}
        {review.status !== 'hidden' && (
          <TouchableOpacity
            style={[
              platformStyles.outlineButton,
              busy && platformStyles.disabled,
            ]}
            disabled={busy}
            onPress={onHide}
            accessibilityRole="button"
          >
            <Text style={platformStyles.outlineButtonText}>Hide</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/** Opens on the pending queue; pull-to-refresh also updates the status counts. */
export default function ReviewsScreen() {
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<string>('pending');
  const params = useMemo(() => ({ search, status: chip }), [search, chip]);
  const query = useReviewPages(params);
  const { data: summary, refetch: refetchSummary } = useReviewSummary();
  const approve = useApproveReview();
  const hide = useHideReview();
  const busyId = approve.isPending
    ? approve.variables
    : hide.isPending
      ? hide.variables
      : undefined;
  const chips = [
    { value: '', label: 'All', count: summary?.total },
    ...STATUSES.map(({ value, label }) => ({
      value,
      label,
      count: summary?.status_counts?.[value],
    })),
  ];

  return (
    <PlatformListScreen
      title="Reviews"
      subtitle="Approved reviews appear on the public home page"
      showBack
      search={search}
      onSearch={setSearch}
      searchPlaceholder="Review, school or reviewer"
      chips={chips}
      chip={chip}
      onChip={setChip}
      query={query}
      onRefresh={() => void refetchSummary()}
      keyOf={review => review.public_id}
      renderItem={review => (
        <ReviewRow
          review={review}
          busy={busyId === review.public_id}
          onApprove={() => approve.mutate(review.public_id)}
          onHide={() => hide.mutate(review.public_id)}
        />
      )}
      noun="review"
      emptyIcon={<Star size={40} color="#94a3b8" />}
      emptyMessage="No reviews found"
      errorMessage="Could not load the reviews"
    />
  );
}
