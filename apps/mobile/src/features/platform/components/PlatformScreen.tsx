/**
 * Building blocks of the platform console detail screens: a gradient header over a
 * scrolling body (loading, not found and pull-to-refresh handled once), section cards
 * and label / value rows.
 */

import { type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { ScreenHeader } from '@/components/ui';
import { layoutStyles } from '@/styles';

import {
  PLATFORM_GRADIENT,
  PLATFORM_PRIMARY,
  platformStyles,
} from './platform-styles';

interface PlatformDetailScreenProps {
  title: string;
  subtitle?: string;
  isLoading: boolean;
  /** True once loading finished without data (failed, or not one of yours). */
  notFound: boolean;
  notFoundMessage: string;
  isRefetching?: boolean;
  onRefresh: () => void;
  headerRight?: ReactNode;
  children?: ReactNode;
}

export function PlatformDetailScreen({
  title,
  subtitle,
  isLoading,
  notFound,
  notFoundMessage,
  isRefetching = false,
  onRefresh,
  headerRight,
  children,
}: Readonly<PlatformDetailScreenProps>) {
  const insets = useSafeAreaInsets();

  let body: ReactNode;
  if (isLoading) {
    body = <LoadingState color={PLATFORM_PRIMARY} />;
  } else if (notFound) {
    body = <ErrorState message={notFoundMessage} onRetry={onRefresh} />;
  } else {
    body = (
      <ScrollView
        contentContainerStyle={[
          platformStyles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} />
        }
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View style={layoutStyles.container}>
      <ScreenHeader
        title={title}
        subtitle={subtitle}
        colors={PLATFORM_GRADIENT}
        right={headerRight}
      />
      {body}
    </View>
  );
}

export function Section({
  title,
  hint,
  children,
}: Readonly<{ title: string; hint?: string; children: ReactNode }>) {
  return (
    <View style={platformStyles.card}>
      <Text style={platformStyles.sectionTitle}>{title}</Text>
      {hint ? <Text style={platformStyles.meta}>{hint}</Text> : null}
      {children}
    </View>
  );
}

/** A label / value line; nothing when the value is empty. */
export function InfoRow({
  label,
  value,
}: Readonly<{ label: string; value?: string | number | null }>) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return (
    <View style={platformStyles.row}>
      <Text style={platformStyles.rowLabel}>{label}</Text>
      <Text style={platformStyles.rowValue}>{String(value)}</Text>
    </View>
  );
}
