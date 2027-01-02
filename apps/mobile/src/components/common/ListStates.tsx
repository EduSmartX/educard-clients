/**
 * ListStates — Shared loading / error / empty states for all list screens
 * Eliminates ~40 lines of duplicated JSX per screen.
 */

import { Colors } from '@educard/shared';
import { AlertCircle, Info } from 'lucide-react-native';
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { stateStyles } from '@/styles';

// ── Loading ──────────────────────────────────────────────────────
interface LoadingStateProps {
  color: string;
  message?: string;
}

export function LoadingState({
  color,
  message = 'Loading...',
}: Readonly<LoadingStateProps>) {
  return (
    <View style={stateStyles.loading}>
      <ActivityIndicator size="large" color={color} />
      <Text style={stateStyles.loadingText}>{message}</Text>
    </View>
  );
}

// ── Error ────────────────────────────────────────────────────────
interface ErrorStateProps {
  message?: string;
  detail?: string;
  onRetry: () => void;
}

export function ErrorState({
  message = 'Failed to load data',
  detail,
  onRetry,
}: Readonly<ErrorStateProps>) {
  return (
    <View style={stateStyles.error}>
      <View style={stateStyles.errorIconCircle}>
        <AlertCircle size={40} color={Colors.error[500]} />
      </View>
      <Text style={stateStyles.errorText}>{message}</Text>
      {detail ? <Text style={stateStyles.errorSubtext}>{detail}</Text> : null}
      <TouchableOpacity style={stateStyles.retryBtn} onPress={onRetry}>
        <Text style={stateStyles.retryText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Empty ────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon: React.ReactNode;
  message?: string;
  subMessage?: string;
  /** A bold headline above the message, e.g. "All caught up!". */
  title?: string;
  /** A small note in a grey pill under the text. */
  hint?: string;
  /** An outlined button under the text. */
  action?: { label: string; onPress: () => void };
  /** Tint of the circle behind the icon. */
  tint?: string;
  /** Colour the icon is drawn in (overrides the colour the screen passed). */
  iconColor?: string;
}

/** A centred card: the icon on a tinted circle, then the text, a hint and an action. */
export function EmptyState({
  icon,
  message = 'No results found',
  subMessage,
  title,
  hint,
  action,
  tint = '#f0fdfa',
  iconColor = '#0d9488',
}: Readonly<EmptyStateProps>) {
  const art = React.isValidElement<{ color?: string; size?: number }>(icon)
    ? React.cloneElement(icon, { color: iconColor, size: 44 })
    : icon;
  return (
    <View style={stateStyles.empty}>
      <View style={stateStyles.emptyArt}>
        <View style={[stateStyles.emptyIconCircle, { backgroundColor: tint }]}>
          {art}
        </View>
        <View style={[stateStyles.emptySparkle, styles.sparkleA]} />
        <View style={[stateStyles.emptySparkle, styles.sparkleB]} />
        <View style={[stateStyles.emptySparkle, styles.sparkleC]} />
      </View>
      {title ? <Text style={stateStyles.emptyTitle}>{title}</Text> : null}
      <Text style={stateStyles.emptyText}>{message}</Text>
      {subMessage ? (
        <Text style={stateStyles.emptySubtext}>{subMessage}</Text>
      ) : null}
      {hint ? (
        <View style={stateStyles.emptyHint}>
          <Info size={14} color={Colors.gray[500]} />
          <Text style={stateStyles.emptyHintText}>{hint}</Text>
        </View>
      ) : null}
      {action ? (
        <TouchableOpacity
          style={stateStyles.emptyAction}
          onPress={action.onPress}
          accessibilityRole="button"
        >
          <Text style={stateStyles.emptyActionText}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// ── Footer (infinite scroll spinner) ─────────────────────────────
interface ListFooterProps {
  isLoading: boolean;
  color: string;
}

export function ListFooter({ isLoading, color }: Readonly<ListFooterProps>) {
  if (!isLoading) return null;
  return (
    <View style={styles.footer}>
      <ActivityIndicator size="small" color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingVertical: 16, alignItems: 'center' },
  sparkleA: {
    top: 6,
    right: 14,
    width: 10,
    height: 10,
    backgroundColor: '#fcd34d',
  },
  sparkleB: {
    bottom: 14,
    left: 12,
    width: 8,
    height: 8,
    backgroundColor: '#5eead4',
  },
  sparkleC: {
    top: 22,
    left: 20,
    width: 5,
    height: 5,
    backgroundColor: '#93c5fd',
  },
});
