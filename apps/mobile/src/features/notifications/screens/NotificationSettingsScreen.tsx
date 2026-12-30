/**
 * Notification settings — shared-stack "NotificationSettings": this phone's notifications
 * permission, then which categories may push (security alerts are always on). The inbox
 * keeps everything either way.
 */

import {
  getRoleGradient,
  NOTIFICATION_TEXT,
  type PushPreferenceCategory,
} from '@educard/shared';
import { Info, Lock, RotateCcw } from 'lucide-react-native';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { ScreenHeader } from '@/components/ui';
import { useAuthStore } from '@/lib/auth-store';
import { layoutStyles } from '@/styles';

import { NotificationIcon } from '../components/NotificationIcon';
import { PushPermissionCard } from '../components/PushPermissionCard';
import {
  usePushPreferences,
  useResetPushPreferences,
  useUpdatePushPreference,
} from '../hooks';

const PRIMARY = '#7c3aed';

interface CategoryRowProps {
  category: PushPreferenceCategory;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
}

function CategoryRow({
  category,
  disabled,
  onChange,
}: Readonly<CategoryRowProps>) {
  return (
    <View style={styles.row}>
      <NotificationIcon category={category.key} size={34} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{category.label}</Text>
        {!!category.description && (
          <Text style={styles.rowDescription}>{category.description}</Text>
        )}
      </View>
      {category.required ? (
        <View style={styles.alwaysOn}>
          <Lock size={13} color="#64748b" />
          <Text style={styles.alwaysOnText}>{NOTIFICATION_TEXT.ALWAYS_ON}</Text>
        </View>
      ) : (
        <Switch
          value={category.enabled}
          disabled={disabled}
          onValueChange={onChange}
          trackColor={{ true: '#a78bfa', false: '#cbd5e1' }}
          thumbColor={category.enabled ? PRIMARY : '#f8fafc'}
          accessibilityLabel={category.label}
        />
      )}
    </View>
  );
}

export default function NotificationSettingsScreen() {
  const role = useAuthStore(state => state.user?.role);
  const { data, isLoading, isError, refetch } = usePushPreferences();
  const update = useUpdatePushPreference();
  const reset = useResetPushPreferences();
  const categories = data?.categories ?? [];

  let content: React.ReactNode;
  if (isLoading) {
    content = <LoadingState color={PRIMARY} />;
  } else if (isError) {
    content = (
      <ErrorState
        message={NOTIFICATION_TEXT.UPDATE_ERROR}
        onRetry={() => void refetch()}
      />
    );
  } else {
    content = (
      <>
        {data && !data.school_push_enabled && (
          <View style={styles.notice}>
            <Info size={16} color="#92400e" />
            <Text style={styles.noticeText}>
              {NOTIFICATION_TEXT.SCHOOL_PUSH_OFF}
            </Text>
          </View>
        )}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>
                {NOTIFICATION_TEXT.PUSH_SECTION}
              </Text>
              <Text style={styles.cardHint}>
                {NOTIFICATION_TEXT.PUSH_SECTION_HINT}
              </Text>
            </View>
          </View>
          {categories.map((category, index) => (
            <View key={category.key}>
              {index > 0 && <View style={styles.separator} />}
              <CategoryRow
                category={category}
                disabled={
                  update.isPending &&
                  update.variables?.category === category.key
                }
                onChange={enabled =>
                  update.mutate({ category: category.key, enabled })
                }
              />
            </View>
          ))}
        </View>
        {categories.length > 0 && (
          <TouchableOpacity
            style={styles.reset}
            onPress={() => reset.mutate()}
            disabled={reset.isPending}
            accessibilityRole="button"
          >
            <RotateCcw size={15} color="#64748b" />
            <Text style={styles.resetText}>
              {NOTIFICATION_TEXT.RESET_DEFAULTS}
            </Text>
          </TouchableOpacity>
        )}
        {categories.some(each => each.required) && (
          <Text style={styles.securityNote}>
            {NOTIFICATION_TEXT.SECURITY_NOTE}
          </Text>
        )}
      </>
    );
  }

  return (
    <View style={layoutStyles.screen}>
      <ScreenHeader
        title={NOTIFICATION_TEXT.SETTINGS_TITLE}
        colors={getRoleGradient(role)}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <PushPermissionCard alwaysShow />
        {content}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 120 },
  notice: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  noticeText: { flex: 1, color: '#92400e', fontSize: 13, lineHeight: 18 },
  card: {
    margin: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  cardHeader: { padding: 16, paddingBottom: 8 },
  cardHeaderText: { gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardHint: { fontSize: 13, color: '#64748b', lineHeight: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
  rowDescription: { fontSize: 12, color: '#64748b', marginTop: 2 },
  alwaysOn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  alwaysOnText: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e2e8f0',
    marginLeft: 62,
  },
  reset: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    padding: 10,
  },
  resetText: { color: '#64748b', fontWeight: '600', fontSize: 14 },
  securityNote: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 12,
    marginHorizontal: 24,
    marginTop: 4,
  },
});
