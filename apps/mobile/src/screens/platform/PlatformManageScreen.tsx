/**
 * Platform Manage tab: the console's tools as icon tiles (the team, complaints, and for
 * EduCard admins the store catalog to view and master data to edit; for agents their
 * schools' ID card uploads). Admins and agents; engineers have no tab.
 */

import { useNavigation } from '@react-navigation/native';
import {
  Database,
  MessageSquareWarning,
  ShoppingBag,
  Star,
  Upload,
  Users,
} from 'lucide-react-native';
import { ScrollView, View } from 'react-native';

import { QuickAccessGrid, type QuickAccessItem } from '@/components/dashboard';
import { ScreenHeader } from '@/components/ui';
import { HeaderActions } from '@/features/search';
import { usePlatformRole } from '@/features/platform';
import {
  PLATFORM_GRADIENT,
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import type { PlatformTabNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';

export default function PlatformManageScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  const { isAdmin } = usePlatformRole();

  const items: QuickAccessItem[] = [
    {
      id: 'team',
      title: isAdmin ? 'EduCard staff' : 'My team',
      icon: Users,
      gradient: ['#7c3aed', '#a78bfa'],
      onPress: () => navigation.navigate('PlatformTeam'),
    },
    {
      id: 'complaints',
      title: 'Complaints',
      icon: MessageSquareWarning,
      gradient: ['#f43f5e', '#fb7185'],
      onPress: () => navigation.navigate('PlatformComplaints', { filter: '' }),
    },
    ...(isAdmin
      ? [
          {
            id: 'reviews',
            title: 'Reviews',
            icon: Star,
            gradient: ['#f59e0b', '#fbbf24'] as const,
            onPress: () => navigation.navigate('PlatformReviews'),
          },
          {
            id: 'store',
            title: 'Store catalog',
            icon: ShoppingBag,
            gradient: ['#0ea5e9', '#38bdf8'] as const,
            onPress: () => navigation.navigate('PlatformStoreCatalog'),
          },
          {
            id: 'masters',
            title: 'Master data',
            icon: Database,
            gradient: ['#0d9488', '#2dd4bf'] as const,
            onPress: () => navigation.navigate('PlatformMasters'),
          },
        ]
      : [
          {
            id: 'id-card-uploads',
            title: 'ID card uploads',
            icon: Upload,
            gradient: ['#0ea5e9', '#38bdf8'] as const,
            onPress: () => navigation.navigate('PlatformDesignRequests'),
          },
        ]),
  ];

  return (
    <View style={layoutStyles.container}>
      <ScreenHeader
        title="Manage"
        subtitle={
          isAdmin
            ? 'Staff, complaints, reviews, the store and master data'
            : 'Your team, complaints and ID card uploads'
        }
        colors={PLATFORM_GRADIENT}
        showBack={false}
        right={<HeaderActions />}
      />
      <ScrollView contentContainerStyle={platformStyles.content}>
        <QuickAccessGrid items={items} accent={PLATFORM_PRIMARY} />
      </ScrollView>
    </View>
  );
}
