/**
 * A "Filters" button with the active filters as removable chips, for lists without a
 * search bar or a gradient header to hold the filter button. Opens the screen's
 * FilterModal.
 */
import { SlidersHorizontal, X } from 'lucide-react-native';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export interface ActiveFilterChip {
  key: string;
  label: string;
}

export function FilterBar({
  active,
  onPress,
  onRemove,
}: Readonly<{
  active: ActiveFilterChip[];
  onPress: () => void;
  onRemove: (key: string) => void;
}>) {
  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={[styles.button, active.length > 0 && styles.buttonOn]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          active.length > 0 ? `Filters, ${active.length} on` : 'Filters'
        }
      >
        <SlidersHorizontal
          size={16}
          color={active.length > 0 ? '#fff' : '#4f46e5'}
        />
        <Text style={[styles.buttonText, active.length > 0 && styles.textOn]}>
          Filters{active.length > 0 ? ` (${active.length})` : ''}
        </Text>
      </TouchableOpacity>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {active.map(item => (
          <TouchableOpacity
            key={item.key}
            style={styles.chip}
            onPress={() => onRemove(item.key)}
            accessibilityRole="button"
            accessibilityLabel={`Remove filter ${item.label}`}
          >
            <Text style={styles.chipText} numberOfLines={1}>
              {item.label}
            </Text>
            <X size={13} color="#4f46e5" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#c7d2fe',
    backgroundColor: '#eef2ff',
  },
  buttonOn: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#4f46e5' },
  textOn: { color: '#fff' },
  chips: { gap: 8, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 220,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e0e7ff',
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#4f46e5' },
});
