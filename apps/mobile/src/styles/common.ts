/**
 * Common Styles
 * Reusable style patterns across the app
 */

import { Colors, getRoleThemeColors } from '@educard/shared';
import { StyleSheet } from 'react-native';

import { Theme } from '@/constants/theme';

const adminTheme = getRoleThemeColors('admin');

// Common Layout Styles
export const layoutStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.colors.background.primary },
  container: { flex: 1, backgroundColor: Theme.colors.background.primary },
  centered: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

// Body/Scroll Content Styles
export const bodyStyles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: Theme.spacing.md, paddingBottom: 100 },
  contentLarge: { padding: Theme.spacing.lg, paddingBottom: 120 },
});

// Card Styles
export const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.surface.card,
    borderRadius: Theme.borderRadius.card,
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
    ...Theme.shadows.md,
  },
  cardLarge: {
    backgroundColor: Theme.colors.surface.card,
    borderRadius: Theme.borderRadius.card,
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
    ...Theme.shadows.md,
  },
});

// Divider Styles
export const dividerStyles = StyleSheet.create({
  basic: { height: 1, backgroundColor: Colors.gray[200] },
  spaced: {
    height: 1,
    backgroundColor: Colors.gray[200],
    marginVertical: Theme.spacing.md,
  },
});

// Note/Info Box Styles
export const noteStyles = StyleSheet.create({
  muted: { marginTop: Theme.spacing.md, padding: Theme.spacing.md },
  mutedText: {
    fontSize: 12,
    color: Colors.gray[500],
    lineHeight: 18,
    textAlign: 'center',
  },
});

// Avatar Styles
export const avatarStyles = StyleSheet.create({
  container: { marginRight: Theme.spacing.md },
  small: {
    width: Theme.componentSize.avatar.sm.width,
    height: Theme.componentSize.avatar.sm.height,
    borderRadius: Theme.borderRadius.avatar.sm,
  },
  medium: {
    width: Theme.componentSize.avatar.md.width,
    height: Theme.componentSize.avatar.md.height,
    borderRadius: Theme.borderRadius.avatar.md,
  },
  large: {
    width: Theme.componentSize.avatar.lg.width,
    height: Theme.componentSize.avatar.lg.height,
    borderRadius: Theme.borderRadius.avatar.lg,
  },
  placeholder: {
    backgroundColor: Theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// Header Styles (Gradient Headers)
export const headerStyles = StyleSheet.create({
  header: {
    paddingTop: 44,
    paddingBottom: 16,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  gradient: {
    paddingTop: 44,
    paddingBottom: 16,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  circle2: {
    position: 'absolute',
    bottom: -50,
    left: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  content: { zIndex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: { flex: 1, marginLeft: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// Search Styles
export const searchStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  input: { flex: 1, marginLeft: 8, fontSize: 14, color: Colors.gray[900] },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
});

// Action Button Styles
export const actionBtnStyles = StyleSheet.create({
  container: { flexDirection: 'column', gap: 6 },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  view: { backgroundColor: Colors.info[50] },
  edit: { backgroundColor: Colors.success[50] },
  delete: { backgroundColor: Colors.error[50] },
});

// State Styles (Loading, Error, Empty)
export const stateStyles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  loadingText: { fontSize: 14, color: Colors.gray[500], marginTop: 12 },

  // Empty and error states are a centred card, so their text never runs to the screen edge.
  empty: {
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  emptyArt: {
    width: 132,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySparkle: { position: 'absolute', borderRadius: 99 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.gray[900],
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[800],
    textAlign: 'center',
    marginTop: 4,
  },
  emptySubtext: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.gray[500],
    textAlign: 'center',
    marginTop: 6,
  },
  emptyHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.gray[100],
  },
  emptyHintText: { fontSize: 12, color: Colors.gray[600] },
  emptyAction: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gray[300],
    backgroundColor: '#fff',
  },
  emptyActionText: { fontSize: 14, fontWeight: '600', color: Colors.gray[900] },

  error: {
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.error[100],
  },
  errorIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.error[50],
    marginBottom: 4,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
    marginTop: 12,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.gray[500],
    marginTop: 6,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: adminTheme.accent,
    borderRadius: 8,
  },
  retryText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});

// Empty State Styles (for loading/empty screens)
export const emptyStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  icon: { marginBottom: 16 },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.gray[700],
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.gray[500],
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});

// List Styles
export const listStyles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 100 },
});

// Typography Styles
export const textStyles = StyleSheet.create({
  title: { fontSize: 15, fontWeight: '600', color: Colors.gray[900] },
  subtitle: { fontSize: 12, color: Colors.gray[500] },
  caption: { fontSize: 11, color: Colors.gray[500] },
  tag: { fontSize: 10, color: Colors.primary[600], fontWeight: '500' },
});
