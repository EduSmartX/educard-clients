/**
 * The console's pill-shaped tab bar (school profile, order, store catalog): a light
 * violet track with the open tab raised in white.
 */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { PLATFORM_PRIMARY } from './platform-styles';

export interface PillTab<T extends string> {
  value: T;
  label: string;
}

export function PillTabs<T extends string>({
  tabs,
  value,
  onChange,
}: Readonly<{
  tabs: readonly PillTab<T>[];
  value: T;
  onChange: (tab: T) => void;
}>) {
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      {tabs.map(tab => {
        const active = tab.value === value;
        return (
          <TouchableOpacity
            key={tab.value}
            style={[styles.tab, active && styles.tabActive]}
            onPress={() => onChange(tab.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[styles.tabText, active && styles.tabTextActive]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ede9fe',
    borderRadius: 999,
    padding: 4,
  },
  // Tabs share the width by their label length, so a long label is not cut short.
  tab: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#fff',
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  tabText: { fontSize: 13, fontWeight: '600', color: '#6b5f8a' },
  tabTextActive: { color: PLATFORM_PRIMARY, fontWeight: '700' },
});
