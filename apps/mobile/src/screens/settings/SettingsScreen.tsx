/**
 * Settings Screen (Role-aware)
 * Organization Settings (admin only) + App Settings (all roles)
 */

import {
  getRoleGradient,
  isPlatformRole,
  SessionSecurityText,
  USER_ROLE_LABELS,
  USER_ROLES,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  Bell,
  User,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  SlidersHorizontal,
  Calendar,
  Camera,
  Megaphone,
  MessageSquare,
  Info,
  Mail,
  Phone,
  Building2,
  Repeat,
  Users,
  Settings2,
  ShoppingBag,
  Package,
  ClipboardCheck,
  IdCard,
  ShieldAlert,
  ShieldQuestion,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  StyleSheet,
  Image,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { logoutAllDevices } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { useShowIdCardReview } from '@/features/store/store-menu-items';
import { useProfileImageUrl, useUserProfile } from '@/hooks';
import { useAuthStore } from '@/lib/auth-store';
import { LinearGradient } from '@/lib/linear-gradient';
import { navigateToScreen, type MenuTarget } from '@/navigation/nav-targets';
import { canOpenScreen } from '@/navigation/screen-roles';
import type { AdminTabNavigation } from '@/navigation/types';
import { headerStyles, layoutStyles } from '@/styles';
import { isAdminRole, isTeacherRole } from '@/utils/role-utils';

const adminGradient = getRoleGradient('admin');

interface SettingItem {
  id: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  screen?: MenuTarget;
  action?: () => void;
}

interface SettingSection {
  title: string;
  items: SettingItem[];
}

// One login can be linked to sibling student accounts.
const switchProfileItem: SettingItem = {
  id: 'switch-profile',
  title: 'Switch Profile',
  subtitle: 'Move to a linked account',
  icon: Repeat,
  iconColor: '#0891b2',
  iconBg: '#cffafe',
  screen: 'SwitchProfile',
};

// ID cards: the school admin and class teachers check and approve their classes' cards.
const idCardApprovalsItem: SettingItem = {
  id: 'id-card-approvals',
  title: 'ID Card Approvals',
  subtitle: 'Approve the cards EduCard designed',
  icon: ClipboardCheck,
  iconColor: '#7c3aed',
  iconBg: '#ede9fe',
  screen: 'StoreProofs',
};

const idCardReviewItem: SettingItem = {
  id: 'id-card-review',
  title: 'ID Card Review',
  subtitle: 'Check each student’s card and fix details',
  icon: IdCard,
  iconColor: '#0d9488',
  iconBg: '#ccfbf1',
  screen: 'IdCardReview',
};

// School-user items EduCard company users do not have.
const PLATFORM_HIDDEN_ITEMS: ReadonlySet<string> = new Set([
  'profile',
  'feedback',
]);

const syncProfilesItem: SettingItem = {
  id: 'sync-profiles',
  title: 'Sync Profiles',
  subtitle: 'Link a sibling account to this login',
  icon: Users,
  iconColor: '#4f46e5',
  iconBg: '#e0e7ff',
  screen: 'SyncProfiles',
};

/**
 * Settings, by role. ID card review shows only once the school has an approved design (as
 * in the web sidebar); class teachers check and approve their classes' ID cards. Sync
 * Profiles shows only when other student accounts use this student's login email. EduCard
 * staff set their own picture (it must follow the photo rules), have no school profile and
 * send no feedback to themselves. Only screens the role has registered are listed (parents
 * have no feedback screen).
 */
export default function SettingsScreen() {
  const navigation = useNavigation<AdminTabNavigation>();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const { profileImageUrl } = useProfileImageUrl();

  const isAdmin = useMemo(() => isAdminRole(user?.role), [user?.role]);
  const isTeacher = useMemo(() => isTeacherRole(user?.role), [user?.role]);
  const showIdCardReview = useShowIdCardReview();
  const idCardItems = showIdCardReview
    ? [idCardApprovalsItem, idCardReviewItem]
    : [idCardApprovalsItem];
  const isStudent = useMemo(
    () => user?.role?.toLowerCase() === USER_ROLES.STUDENT,
    [user?.role],
  );
  const { data: profile } = useUserProfile();
  const canSync = isStudent && !!profile?.can_sync_profiles;

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  /** The backend ends this session too, so it is cleared here without calling /auth/logout/. */
  const logoutEverywhere = async () => {
    try {
      await logoutAllDevices();
    } catch (error) {
      Alert.alert(
        SessionSecurityText.TITLE,
        getErrorMessage(error, SessionSecurityText.FAILED),
      );
      return;
    }
    await logout({ notifyServer: false });
    Alert.alert(SessionSecurityText.TITLE, SessionSecurityText.SUCCESS);
  };

  const handleLogoutAllDevices = () => {
    Alert.alert(
      SessionSecurityText.CONFIRM_TITLE,
      SessionSecurityText.CONFIRM_DESCRIPTION,
      [
        { text: SessionSecurityText.CANCEL_BUTTON, style: 'cancel' },
        {
          text: SessionSecurityText.CONFIRM_BUTTON,
          style: 'destructive',
          onPress: () => void logoutEverywhere(),
        },
      ],
    );
  };

  const handleItemPress = (item: SettingItem) => {
    if (item.action) {
      item.action();
      return;
    }
    if (item.screen) {
      navigateToScreen(navigation, item.screen);
    }
  };

  const organizationSection: SettingSection = {
    title: 'ORGANIZATION',
    items: [
      {
        id: 'organization',
        title: 'Organization',
        subtitle: 'Info & address details',
        icon: Building2,
        iconColor: '#0d9488',
        iconBg: '#ccfbf1',
        screen: 'Organization',
      },
      {
        id: 'preferences',
        title: 'Organization Preferences',
        subtitle: 'School settings & policies',
        icon: SlidersHorizontal,
        iconColor: '#0284c7',
        iconBg: '#e0f2fe',
        screen: 'Preferences',
      },
      {
        id: 'announcements',
        title: 'Announcements',
        subtitle: 'View status and retry failed sends',
        icon: Megaphone,
        iconColor: '#7c3aed',
        iconBg: '#f3e8ff',
        screen: 'Announcements',
      },
      {
        id: 'store-catalog',
        title: 'Store',
        subtitle: 'Order ID cards, uniforms and supplies',
        icon: ShoppingBag,
        iconColor: '#ea580c',
        iconBg: '#ffedd5',
        screen: 'StoreCatalog',
      },
      {
        id: 'store-orders',
        title: 'Store Orders',
        subtitle: 'Track placed orders through to delivery',
        icon: Package,
        iconColor: '#0891b2',
        iconBg: '#cffafe',
        screen: 'StoreOrders',
      },
      {
        id: 'store-setup',
        title: 'Store Setup',
        subtitle: 'Product looks, photos and ID card designs',
        icon: Settings2,
        iconColor: '#4f46e5',
        iconBg: '#e0e7ff',
        screen: 'StoreSetup',
      },
      ...idCardItems,
      {
        id: 'holidays',
        title: 'Holiday Calendar',
        subtitle: 'Manage holidays & events',
        icon: Calendar,
        iconColor: '#dc2626',
        iconBg: '#fee2e2',
        screen: 'Holidays',
      },
    ],
  };

  const appSection: SettingSection = {
    title: 'APP',
    items: [
      {
        id: 'profile',
        title: isStudent ? 'My Profile' : 'Edit Profile',
        subtitle: isStudent ? 'View your details' : 'Update your information',
        icon: User,
        iconColor: '#2563eb',
        iconBg: '#eff6ff',
        screen: 'Profile',
      },
      {
        id: 'notifications',
        title: 'Notifications',
        subtitle: 'What reaches this phone',
        icon: Bell,
        iconColor: '#7c3aed',
        iconBg: '#f5f3ff',
        screen: 'NotificationSettings',
      },
      {
        id: 'security',
        title: 'Change Password',
        subtitle: 'Update your password',
        icon: Shield,
        iconColor: '#059669',
        iconBg: '#dcfce7',
        screen: 'ChangePassword',
      },
      {
        id: 'security-questions',
        title: 'Security Questions',
        subtitle: 'Unlock codes after too many wrong tries',
        icon: ShieldQuestion,
        iconColor: '#d97706',
        iconBg: '#fef3c7',
        screen: 'SecurityQuestions',
      },
      {
        id: 'change-email',
        title: 'Change Email',
        subtitle: 'Update your email address',
        icon: Mail,
        iconColor: '#10b981',
        iconBg: '#d1fae5',
        screen: 'ChangeEmail',
      },
      {
        id: 'change-phone',
        title: 'Change Phone',
        subtitle: 'Update your phone number',
        icon: Phone,
        iconColor: '#8b5cf6',
        iconBg: '#ede9fe',
        screen: 'ChangePhone',
      },
      ...(isStudent ? [switchProfileItem] : []),
      ...(canSync ? [syncProfilesItem] : []),
      {
        id: 'feedback',
        title: 'Feedback & Rating',
        subtitle: 'Share ideas, report issues, rate us',
        icon: MessageSquare,
        iconColor: '#7c3aed',
        iconBg: '#f5f3ff',
        screen: 'Feedback',
      },
      {
        id: 'help',
        title: 'Help & Support',
        subtitle: 'FAQs, contact support',
        icon: HelpCircle,
        iconColor: '#64748b',
        iconBg: '#f1f5f9',
        screen: 'HelpSupport',
      },
    ],
  };

  const teacherIdCardSection: SettingSection = {
    title: 'ID CARDS',
    items: idCardItems,
  };

  const platformProfileSection: SettingSection = {
    title: 'PROFILE',
    items: [
      {
        id: 'profile-photo',
        title: 'Profile Picture',
        subtitle: profileImageUrl
          ? 'Change or remove your photo'
          : 'Add a clear photo of your face',
        icon: Camera,
        iconColor: '#7c3aed',
        iconBg: '#ede9fe',
        screen: 'PlatformMyPhoto',
      },
    ],
  };

  let sections: SettingSection[] = [appSection];
  if (isPlatformRole(user?.role)) {
    sections = [
      platformProfileSection,
      {
        ...appSection,
        items: appSection.items.filter(
          item => !PLATFORM_HIDDEN_ITEMS.has(item.id),
        ),
      },
    ];
  } else if (isAdmin) {
    sections = [organizationSection, appSection];
  } else if (isTeacher) {
    sections = [teacherIdCardSection, appSection];
  } else if (isStudent) {
    sections = [appSection];
  }
  sections = sections
    .map(section => ({
      ...section,
      items: section.items.filter(
        item => !item.screen || canOpenScreen(user?.role, item.screen),
      ),
    }))
    .filter(section => section.items.length > 0);

  const initials = (user?.full_name ?? user?.first_name ?? user?.role ?? 'U')
    .charAt(0)
    .toUpperCase();

  return (
    <View style={layoutStyles.container}>
      <LinearGradient colors={adminGradient} style={headerStyles.header}>
        <Animated.View
          entering={FadeIn.delay(100)}
          style={headerStyles.circle1}
          pointerEvents="none"
        />
        <Animated.View
          entering={FadeIn.delay(200)}
          style={headerStyles.circle2}
          pointerEvents="none"
        />
        <View style={headerStyles.content}>
          <Animated.View
            entering={FadeInDown.delay(100).springify()}
            style={st.headerProfile}
          >
            {profileImageUrl ? (
              <Image
                source={{ uri: profileImageUrl }}
                style={st.avatarImage}
                resizeMode="cover"
              />
            ) : (
              <View style={st.avatarCircle}>
                <Text style={st.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={st.headerInfo}>
              <Text style={st.headerName}>
                {user?.full_name ?? user?.first_name ?? 'User'}
              </Text>
              <Text style={st.headerEmail}>{user?.email ?? ''}</Text>
              <View style={st.roleBadge}>
                <Text style={st.roleText}>
                  {USER_ROLE_LABELS[
                    user?.role as keyof typeof USER_ROLE_LABELS
                  ] ?? 'Staff'}
                </Text>
              </View>
            </View>
          </Animated.View>
        </View>
      </LinearGradient>

      <ScrollView style={st.body} contentContainerStyle={st.bodyContent}>
        {sections.map((section, sIdx) => (
          <Animated.View
            key={section.title}
            entering={FadeInDown.delay(100 + sIdx * 80).springify()}
          >
            <Text style={st.sectionTitle}>{section.title}</Text>
            <View style={st.sectionCard}>
              {section.items.map((item, iIdx) => {
                const Icon = item.icon;
                const iconBgStyle = { backgroundColor: item.iconBg };
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      st.settingRow,
                      iIdx < section.items.length - 1 && st.settingRowBorder,
                    ]}
                    activeOpacity={0.6}
                    onPress={() => handleItemPress(item)}
                  >
                    <View style={[st.iconCircle, iconBgStyle]}>
                      <Icon size={18} color={item.iconColor} strokeWidth={2} />
                    </View>
                    <View style={st.settingInfo}>
                      <Text style={st.settingTitle}>{item.title}</Text>
                      {!!item.subtitle && (
                        <Text style={st.settingSubtitle}>{item.subtitle}</Text>
                      )}
                    </View>
                    <ChevronRight size={18} color="#cbd5e1" />
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        ))}

        <Animated.View entering={FadeInDown.delay(500).springify()}>
          <View style={st.sectionCard}>
            <TouchableOpacity
              style={[st.settingRow, st.settingRowBorder]}
              activeOpacity={0.6}
              onPress={handleLogoutAllDevices}
            >
              <View style={[st.iconCircle, st.logoutAllIconBg]}>
                <ShieldAlert size={18} color="#d97706" strokeWidth={2} />
              </View>
              <View style={st.settingInfo}>
                <Text style={st.settingTitle}>{SessionSecurityText.TITLE}</Text>
                <Text style={st.settingSubtitle}>
                  Sign out every phone, tablet and browser
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={st.settingRow}
              activeOpacity={0.6}
              onPress={handleLogout}
            >
              <View style={[st.iconCircle, st.logoutIconBg]}>
                <LogOut size={18} color="#dc2626" strokeWidth={2} />
              </View>
              <View style={st.settingInfo}>
                <Text style={[st.settingTitle, st.logoutTitle]}>Logout</Text>
                <Text style={st.settingSubtitle}>Sign out of your account</Text>
              </View>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <View style={st.versionRow}>
          <Info size={14} color="#cbd5e1" />
          <Text style={st.versionText}>EduCard v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 8,
  },
  headerInfo: { flex: 1 },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarText: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerName: { fontSize: 18, fontWeight: '700', color: '#fff' },
  headerEmail: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 6,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'capitalize',
  },

  body: { flex: 1, backgroundColor: '#f8fafc' },
  bodyContent: { padding: 16, paddingBottom: 100 },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 16,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingRowBorder: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIconBg: { backgroundColor: '#fee2e2' },
  logoutAllIconBg: { backgroundColor: '#fef3c7' },
  logoutTitle: { color: '#dc2626' },
  settingInfo: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
  settingSubtitle: { fontSize: 12, color: '#94a3b8', marginTop: 2 },

  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    marginBottom: 16,
  },
  versionText: { fontSize: 12, color: '#cbd5e1' },
});
