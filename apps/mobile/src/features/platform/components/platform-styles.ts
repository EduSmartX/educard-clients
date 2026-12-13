/**
 * Shared look of the platform console screens: the violet → teal header (as on the web
 * console) and the card, row and button styles every screen uses.
 */

import { StyleSheet } from 'react-native';

export const PLATFORM_GRADIENT = ['#7c3aed', '#0d9488'] as const;
export const PLATFORM_PRIMARY = '#7c3aed';
/** Text and icons on the light violet (secondary) buttons. */
export const PLATFORM_SOFT_TEXT = '#6d28d9';

export const platformStyles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardBody: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748b' },
  body: { fontSize: 14, color: '#334155', lineHeight: 20 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
  },
  rowLabel: { fontSize: 13, color: '#64748b' },
  rowValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    flexShrink: 1,
    textAlign: 'right',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: PLATFORM_PRIMARY,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  // Secondary actions: a light violet tint, so they read as buttons without
  // competing with the solid primary one.
  outlineButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f5f3ff',
  },
  outlineButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: PLATFORM_SOFT_TEXT,
  },
  // An unselected choice in a row of options (the selected one takes its tone).
  choiceButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  choiceButtonText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  dangerButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
  },
  dangerButtonText: { fontSize: 13, fontWeight: '700', color: '#e11d48' },
  disabled: { opacity: 0.5 },
  note: {
    fontSize: 12,
    color: '#92400e',
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#fff',
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top' },
});
