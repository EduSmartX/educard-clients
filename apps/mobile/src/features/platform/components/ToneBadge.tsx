/**
 * Coloured badges and name avatars for the platform console. Which tone a school, person
 * or ticket gets comes from @educard/shared (the same as the web); this file only maps
 * each tone to colours.
 */

import {
  nameColourIndex,
  pillTone,
  type PlatformStatus,
  type PlatformTone,
} from '@educard/shared';
import { StyleSheet, Text, View } from 'react-native';

import { ProfileAvatar } from '@/components/common/ProfileAvatar';

export const TONE_COLORS: Record<
  PlatformTone,
  { bg: string; text: string; border: string }
> = {
  violet: { bg: '#f3efff', text: '#6d28d9', border: '#ddd6fe' },
  teal: { bg: '#f0fdfa', text: '#0f766e', border: '#99f6e4' },
  blue: { bg: '#f0f9ff', text: '#0369a1', border: '#bae6fd' },
  amber: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  emerald: { bg: '#e9f8f0', text: '#16845b', border: '#a7f3d0' },
  rose: { bg: '#fff1f2', text: '#e11d48', border: '#fecdd3' },
  slate: { bg: '#f8fafc', text: '#475569', border: '#e2e8f0' },
};

export function ToneBadge({
  tone = 'slate',
  label,
}: Readonly<{ tone?: PlatformTone; label: string }>) {
  const colors = TONE_COLORS[tone];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.text, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** A shared status rule's result (school, staff, agent fit). */
export function StatusBadge({ status }: Readonly<{ status: PlatformStatus }>) {
  return <ToneBadge tone={status.tone} label={status.label} />;
}

/** A backend status pill (ok / warn / bad / off). */
export function PillBadge({
  label,
  pill,
}: Readonly<{ label: string; pill: string | undefined }>) {
  return <ToneBadge tone={pillTone(pill)} label={label} />;
}

const AVATAR_TONES: PlatformTone[] = [
  'violet',
  'teal',
  'blue',
  'amber',
  'rose',
];

/** Initials (or the photo) on a colour that stays the same for the name. */
export function NameAvatar({
  name,
  photo,
  size = 40,
}: Readonly<{ name: string; photo?: string | null; size?: number }>) {
  const tone = AVATAR_TONES[nameColourIndex(name, AVATAR_TONES.length)];
  return (
    <ProfileAvatar
      name={name}
      imageUri={photo}
      size={size}
      bgColor={TONE_COLORS[tone].border}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: { fontSize: 11, fontWeight: '700' },
});
