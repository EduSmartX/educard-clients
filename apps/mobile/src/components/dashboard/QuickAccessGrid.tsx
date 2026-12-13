/**
 * QuickAccessGrid - a dashboard's grid of icon tiles (three a row on phones, four on
 * tablets). A tile without `onPress` is a feature still to come: dimmed, tagged "Soon".
 */

import { Star, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { LinearGradient } from '@/lib/linear-gradient';

export interface QuickAccessItem {
  id: string;
  title: string;
  icon: LucideIcon;
  gradient: readonly [string, string];
  onPress?: () => void;
}

interface QuickAccessGridProps {
  items: QuickAccessItem[];
  title?: string;
  /** Colour of the star beside the title. */
  accent?: string;
}

export function QuickAccessGrid({
  items,
  title = 'Quick Access',
  accent = '#10b981',
}: Readonly<QuickAccessGridProps>) {
  const { width } = useWindowDimensions();
  const itemWidth = width >= 768 ? styles.itemTablet : styles.itemPhone;

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Star size={16} color={accent} />
      </View>
      <View style={styles.grid}>
        {items.map(item => {
          const Icon = item.icon;
          const comingSoon = !item.onPress;
          return (
            <View key={item.id} style={[styles.item, itemWidth]}>
              <PressableScale
                style={[styles.card, comingSoon && styles.cardSoon]}
                onPress={item.onPress}
                disabled={comingSoon}
                accessibilityLabel={
                  comingSoon ? `${item.title}, coming soon` : item.title
                }
              >
                <LinearGradient
                  colors={item.gradient}
                  style={styles.icon}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Icon size={22} color="#fff" strokeWidth={2} />
                </LinearGradient>
                <Text style={styles.label}>{item.title}</Text>
                {comingSoon ? <Text style={styles.soon}>Soon</Text> : null}
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  item: { alignItems: 'center', padding: 6 },
  itemPhone: { width: '33.333%' },
  itemTablet: { width: '25%' },
  card: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
    borderRadius: 18,
    width: '100%',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f0fdf4',
  },
  cardSoon: { opacity: 0.55 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  soon: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
});
