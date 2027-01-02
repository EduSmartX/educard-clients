/**
 * Store Setup Screen - the school's product looks and ID card designs (org admin)
 */
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreHeader } from '@/features/store/components/StoreHeader';
import { storeStyles as s } from '@/features/store/components/store-styles';
import { layoutStyles } from '@/styles';

import { IdCardSetup } from './setup/IdCardSetup';
import { ProductLooksSetup } from './setup/ProductLooksSetup';

type SetupTab = 'products' | 'id-cards';

const TABS: { value: SetupTab; label: string }[] = [
  { value: 'products', label: 'Products' },
  { value: 'id-cards', label: 'ID cards' },
];

export default function StoreSetupScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<SetupTab>('products');

  return (
    <View style={layoutStyles.container}>
      <StoreHeader title="Store setup" />

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(item => {
          const selected = item.value === tab;
          return (
            <TouchableOpacity
              key={item.value}
              style={[s.pill, selected && s.pillActive]}
              onPress={() => setTab(item.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text style={[s.pillText, selected && s.pillTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'products' ? <ProductLooksSetup /> : <IdCardSetup />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  content: { padding: 16 },
});
