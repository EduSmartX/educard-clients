/**
 * The password rules as a checklist that ticks off while the person types. Used on
 * every screen where a new password is chosen; the server checks the same rules.
 */

import { Colors, PASSWORD_RULES } from '@educard/shared';
import { CheckCircle2, Circle } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

interface PasswordRulesProps {
  password: string;
  /** When given, a "Passwords match" line is added. */
  confirmPassword?: string;
}

function RuleLine({ met, label }: Readonly<{ met: boolean; label: string }>) {
  const Icon = met ? CheckCircle2 : Circle;
  return (
    <View style={styles.row}>
      <Icon size={15} color={met ? Colors.success[500] : Colors.gray[300]} />
      <Text style={[styles.text, met && styles.met]}>{label}</Text>
    </View>
  );
}

export function PasswordRules({
  password,
  confirmPassword,
}: Readonly<PasswordRulesProps>) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>Your password needs</Text>
      {PASSWORD_RULES.map(rule => (
        <RuleLine key={rule.id} met={rule.test(password)} label={rule.label} />
      ))}
      {confirmPassword === undefined ? null : (
        <RuleLine
          met={password.length > 0 && password === confirmPassword}
          label="Passwords match"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: Colors.gray[50],
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 6,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.gray[600],
    marginBottom: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 13, color: Colors.gray[500] },
  met: { color: Colors.success[600] },
});
