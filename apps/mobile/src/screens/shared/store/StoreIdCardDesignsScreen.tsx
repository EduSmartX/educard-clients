/**
 * Store ID card designs - choose an EduCard template or upload the school's own
 * artwork. The current card is shown on the setup screen; this is the add / update step.
 */
import { useNavigation } from '@react-navigation/native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreHeader } from '@/features/store/components/StoreHeader';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';

import { IdCardDesignPicker } from './setup/IdCardSetup';

export default function StoreIdCardDesignsScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();

  return (
    <View style={layoutStyles.container}>
      <StoreHeader title="Choose ID card design" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <IdCardDesignPicker onDone={() => navigation.goBack()} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
});
