import { NOTIFICATION_CONFIG, NOTIFICATION_TEXT } from '@educard/shared';
import { BellRing } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  enablePush,
  isPushPromptSnoozed,
  pushPermission,
  snoozePushPrompt,
  type PushPermission,
} from '../push/push-service';

interface PushPermissionCardProps {
  /** Settings shows the card even when snoozed, and the "on" state too. */
  alwaysShow?: boolean;
}

/**
 * Asks to turn on push before the system prompt does ("Turn on" shows it; "Not now" hides
 * the card for two weeks). Blocked: a link to system settings. Rechecks on return to the app.
 */
export function PushPermissionCard({
  alwaysShow = false,
}: Readonly<PushPermissionCardProps>) {
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [snoozed, setSnoozed] = useState(false);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    setPermission(await pushPermission());
    setSnoozed(
      await isPushPromptSnoozed(NOTIFICATION_CONFIG.PROMPT_SNOOZE_DAYS),
    );
  }, []);

  useEffect(() => {
    void check();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void check();
      }
    });
    return () => subscription.remove();
  }, [check]);

  if (!permission || permission === 'unavailable') {
    return null;
  }
  if (!alwaysShow && (permission === 'granted' || snoozed)) {
    return null;
  }

  const turnOn = async () => {
    setBusy(true);
    try {
      setPermission(await enablePush());
    } finally {
      setBusy(false);
    }
  };

  const notNow = async () => {
    await snoozePushPrompt();
    setSnoozed(true);
  };

  let body: string = NOTIFICATION_TEXT.TURN_ON_BODY;
  if (permission === 'granted') {
    body = 'Notifications are on for this phone.';
  } else if (permission === 'blocked') {
    body =
      'Notifications are turned off for EduCard. Turn them on in your phone settings.';
  }

  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <BellRing size={20} color="#7c3aed" />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{NOTIFICATION_TEXT.TURN_ON_TITLE}</Text>
        <Text style={styles.body}>{body}</Text>
        {permission === 'prompt' && (
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primary}
              onPress={() => void turnOn()}
              disabled={busy}
              accessibilityRole="button"
            >
              {busy ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.primaryText}>
                  {NOTIFICATION_TEXT.TURN_ON}
                </Text>
              )}
            </TouchableOpacity>
            {!alwaysShow && (
              <TouchableOpacity
                style={styles.secondary}
                onPress={() => void notNow()}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryText}>
                  {NOTIFICATION_TEXT.NOT_NOW}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {permission === 'blocked' && (
          <TouchableOpacity
            style={[styles.primary, styles.actions]}
            onPress={() => void Linking.openSettings()}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Open settings</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    margin: 16,
    marginBottom: 4,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ede9fe',
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f3ff',
  },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  body: { fontSize: 13, color: '#475569', marginTop: 3, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  primary: {
    alignSelf: 'flex-start',
    minWidth: 88,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#7c3aed',
  },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  secondary: { paddingHorizontal: 12, paddingVertical: 9 },
  secondaryText: { color: '#64748b', fontWeight: '600', fontSize: 13 },
});
