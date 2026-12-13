/**
 * The profile photo rules in a card that starts closed: only "Photo rules" shows until
 * it is tapped. Shown wherever a profile picture is added or changed; the server checks
 * every rule when the photo is uploaded.
 */

import { PROFILE_PHOTO_RULES } from '@educard/shared';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const TEAL = '#0f766e';

export function PhotoRules() {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setOpen(value => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? 'Hide photo rules' : 'Show photo rules'}
      >
        <ShieldCheck size={17} color={TEAL} />
        <Text style={styles.title}>Photo rules</Text>
        <Chevron size={20} color="#64748b" />
      </TouchableOpacity>
      {open ? (
        <>
          <Text style={styles.hint}>
            Every photo is checked against these rules when it is saved.
          </Text>
          {PROFILE_PHOTO_RULES.map(rule => (
            <View key={rule} style={styles.rule}>
              <CheckCircle2 size={16} color={TEAL} />
              <Text style={styles.ruleText}>{rule}</Text>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    gap: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
  hint: { fontSize: 12, color: '#64748b' },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  ruleText: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 19 },
});
