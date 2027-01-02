/**
 * TileHub - a footer tab page of tiles in titled sections (e.g. the school admin's Store
 * and Admin tabs). Tiles for screens the role cannot open are left out, and so is a
 * section with none left. `counts` puts a number under a tile, by tile id.
 */

import { useNavigation } from '@react-navigation/native';
import type { LucideIcon } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type DimensionValue,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { ManagementItem } from '@/components/screens/ManagementScreenBase';
import { getMediaUrl } from '@/constants/config';
import { useMyProfilePhoto } from '@/hooks';
import { useResponsive } from '@/hooks/useResponsive';
import { useAuthStore } from '@/lib/auth-store';
import { LinearGradient } from '@/lib/linear-gradient';
import { navigateToScreen, type MenuTarget } from '@/navigation/nav-targets';
import { canOpenScreen } from '@/navigation/screen-roles';
import type { AdminTabNavigation } from '@/navigation/types';

export interface TileSection {
  title: string;
  items: ManagementItem[];
}

interface TileHubProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  gradient: readonly [string, string, ...string[]];
  sections: TileSection[];
  counts?: Record<string, number | undefined>;
  settingsScreen?: MenuTarget;
}

export function TileHub({
  title,
  subtitle,
  icon: HeaderIcon,
  gradient,
  sections,
  counts = {},
  settingsScreen = 'Settings',
}: Readonly<TileHubProps>) {
  const navigation = useNavigation<AdminTabNavigation>();
  const { gridColumns, horizontalPadding } = useResponsive();
  const user = useAuthStore(state => state.user);
  const { data: profilePhoto } = useMyProfilePhoto();
  const [imgError, setImgError] = useState(false);

  const visibleSections = useMemo(
    () =>
      sections
        .map(section => ({
          ...section,
          items: section.items.filter(item =>
            canOpenScreen(user?.role, item.screen),
          ),
        }))
        .filter(section => section.items.length > 0),
    [sections, user?.role],
  );

  const goToSettings = useCallback(() => {
    navigateToScreen(navigation, settingsScreen);
  }, [navigation, settingsScreen]);

  const profileImageUrl =
    getMediaUrl(profilePhoto?.thumbnail_url) ?? getMediaUrl(profilePhoto?.url);
  const gridItemStyle = { width: `${100 / gridColumns}%` as DimensionValue };
  let tileIndex = 0;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.headerTitleRow}>
              <HeaderIcon size={20} color="rgba(255,255,255,0.85)" />
              <Text style={styles.headerTitle}>{title}</Text>
            </View>
            <Text style={styles.headerSubtitle}>{subtitle}</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={goToSettings}
            activeOpacity={0.8}
            accessibilityLabel="Settings"
          >
            {profileImageUrl && !imgError ? (
              <Image
                source={{ uri: profileImageUrl }}
                style={styles.profileImage}
                resizeMode="cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <Text style={styles.profileFallbackText}>
                {(user?.full_name ?? 'A').charAt(0).toUpperCase()}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        {visibleSections.map(section => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.grid}>
              {section.items.map(item => {
                const ItemIcon = item.icon;
                const count = counts[item.id];
                tileIndex += 1;
                return (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.delay(tileIndex * 40).duration(350)}
                    style={[styles.gridItem, gridItemStyle]}
                  >
                    <TouchableOpacity
                      style={styles.tile}
                      onPress={() => navigateToScreen(navigation, item.screen)}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={item.gradient}
                        style={styles.iconCircle}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <ItemIcon size={24} color="#fff" strokeWidth={2} />
                      </LinearGradient>
                      <Text style={styles.tileLabel} numberOfLines={2}>
                        {item.title}
                      </Text>
                      {count !== undefined && (
                        <View style={styles.countBadge}>
                          <Text
                            style={[
                              styles.countText,
                              { color: item.gradient[0] },
                            ]}
                          >
                            {count.toLocaleString()}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  circle2: {
    position: 'absolute',
    bottom: -60,
    left: -30,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flex: 1 },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImage: { width: 44, height: 44 },
  profileFallbackText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  content: { flex: 1 },
  scrollContent: { paddingTop: 8, paddingBottom: 110 },
  section: { marginTop: 12 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
    marginLeft: 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  gridItem: { padding: 6 },
  tile: {
    minHeight: 128,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tileLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
  },
  countBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  countText: { fontSize: 12, fontWeight: '700' },
});
