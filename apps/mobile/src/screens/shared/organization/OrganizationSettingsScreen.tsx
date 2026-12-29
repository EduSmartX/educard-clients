import {
  Colors,
  getRoleGradient,
  isRefusedRequestError,
  QueryKeys,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  ChevronLeft,
  IdCard,
  MapPin,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import {
  getOrganizationProfile,
  type OrganizationProfile,
} from '@/api/organization';
import { SchoolCardDetails } from '@/features/store/components/SchoolCardDetails';
import { useSchoolCardFields } from '@/features/store/hooks/use-id-card-fields';
import { LinearGradient } from '@/lib/linear-gradient';
import { cardStyles, headerStyles, layoutStyles } from '@/styles/common';

import { OrganizationInfoForm } from './OrganizationInfoForm';
import { OrganizationAddressForm } from './OrganizationAddressForm';

const adminGradient = getRoleGradient('admin');

type Tab = 'info' | 'address' | 'idCard';

export default function OrganizationSettingsScreen() {
  const navigation = useNavigation();
  const [tab, setTab] = useState<Tab>('info');

  const {
    data: organization,
    isLoading,
    isError,
  } = useQuery({
    queryKey: QueryKeys.ORGANIZATION.PROFILE,
    queryFn: getOrganizationProfile,
  });

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  let content: React.ReactNode;
  if (isLoading) {
    content = (
      <View style={styles.centerBox}>
        <ActivityIndicator color={Colors.primary[600]} />
      </View>
    );
  } else if (isError || !organization) {
    content = (
      <View style={styles.centerBox}>
        <Text style={styles.errorText}>
          Unable to load organization details.
        </Text>
      </View>
    );
  } else {
    content = (
      <OrganizationTabs organization={organization} tab={tab} setTab={setTab} />
    );
  }

  return (
    <View style={layoutStyles.container}>
      <LinearGradient colors={adminGradient} style={headerStyles.header}>
        <View style={headerStyles.circle1} pointerEvents="none" />
        <View style={headerStyles.circle2} pointerEvents="none" />
        <View style={headerStyles.content}>
          <View style={headerStyles.topRow}>
            <TouchableOpacity
              style={headerStyles.backBtn}
              onPress={handleBack}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <ChevronLeft size={24} color="#fff" />
            </TouchableOpacity>
            <View style={headerStyles.titleContainer}>
              <Text style={headerStyles.title}>Organization</Text>
              <Text style={headerStyles.subtitle}>
                Manage organization details
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {content}
    </View>
  );
}

function TabButton({
  label,
  icon: Icon,
  active,
  onPress,
}: Readonly<{
  label: string;
  icon: LucideIcon;
  active: boolean;
  onPress: () => void;
}>) {
  return (
    <TouchableOpacity
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
    >
      <Icon size={16} color={active ? Colors.primary[600] : Colors.gray[500]} />
      <Text style={[styles.tabText, active && styles.tabTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function OrganizationTabs({
  organization,
  tab,
  setTab,
}: Readonly<{
  organization: OrganizationProfile;
  tab: Tab;
  setTab: (tab: Tab) => void;
}>) {
  // The ID card tab shows when EduCard set up school details for the school's design, or
  // when they could not be loaded (the tab then offers Retry). A loaded empty list hides
  // it, and a hidden tab falls back to Info.
  const cardQuery = useSchoolCardFields('organization');
  const cardFields = cardQuery.data;
  const cardLoadFailed =
    cardQuery.isError && !cardFields && !isRefusedRequestError(cardQuery.error);
  const hasCardDetails = Boolean(cardFields?.length) || cardLoadFailed;
  const shownTab: Tab = tab === 'idCard' && !hasCardDetails ? 'info' : tab;

  let body: React.ReactNode;
  if (shownTab === 'idCard') {
    body = <SchoolCardDetails />;
  } else {
    body = (
      <View style={cardStyles.cardLarge}>
        {shownTab === 'address' ? (
          <OrganizationAddressForm organization={organization} />
        ) : (
          <OrganizationInfoForm organization={organization} />
        )}
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.tabs}>
        <TabButton
          label="Info"
          icon={Building2}
          active={shownTab === 'info'}
          onPress={() => setTab('info')}
        />
        <TabButton
          label="Address"
          icon={MapPin}
          active={shownTab === 'address'}
          onPress={() => setTab('address')}
        />
        {hasCardDetails && (
          <TabButton
            label="ID card"
            icon={IdCard}
            active={shownTab === 'idCard'}
            onPress={() => setTab('idCard')}
          />
        )}
      </View>

      {body}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 14,
    color: Colors.danger[600],
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    backgroundColor: '#ffffff',
  },
  tabActive: {
    borderColor: Colors.primary[400],
    backgroundColor: Colors.primary[50],
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[500],
  },
  tabTextActive: {
    color: Colors.primary[600],
  },
});
