/**
 * The filter button for a gradient screen header: opens the screen's FilterModal and
 * shows how many filters are on. Screens with a search bar use its filter button instead.
 */
import { SlidersHorizontal } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export function FilterButton({
  count,
  onPress,
}: Readonly<{ count: number; onPress: () => void }>) {
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Filters, ${count} on` : 'Filters'}
      hitSlop={6}
    >
      <SlidersHorizontal size={18} color="#fff" />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

/** How many filters are on: non-empty values, true toggles and non-empty lists. */
export function countActiveFilters(filters: Record<string, unknown>): number {
  return Object.values(filters).filter(value =>
    Array.isArray(value)
      ? value.length > 0
      : value !== '' &&
        value !== undefined &&
        value !== null &&
        value !== false,
  ).length;
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
