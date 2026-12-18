/**
 * Global search (mobile). School users search their own school, narrowed to what their
 * role can open; EduCard staff search the platform. Typing matches pages from the
 * role's menus on the device, with no API call; the keyboard's search key (or the
 * "Search records for" row) searches records. Server results follow the pages in
 * groups, each with its quick actions (a student's Attendance, Marks, Fees) as chips.
 */

import {
  getRoleGradient,
  isPlatformRole,
  isSearchable,
  isSearchUnavailable,
  normaliseSearchQuery,
  SEARCH_GROUP_LIMIT,
  SEARCH_MAX_LENGTH,
  SEARCH_MODULE_LABELS,
  SEARCH_PAGE_LIMIT,
  SEARCH_TAB_LIMIT,
  SearchExperience,
  SearchItemTypes as Types,
  SearchText,
  searchPages,
  USER_ROLES,
  type SearchItem,
  type SearchTargetValue,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  BookMarked,
  Building2,
  CalendarDays,
  ClipboardList,
  Database,
  FileText,
  GraduationCap,
  History,
  Megaphone,
  MessageSquare,
  Package,
  Receipt,
  School,
  Search,
  ShoppingCart,
  Tag,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenHeader } from '@/components/ui';
import { PLATFORM_GRADIENT } from '@/features/platform/components/platform-styles';
import { useAuthStore } from '@/lib/auth-store';
import type { SharedStackNavigation } from '@/navigation/types';

import { addRecent, getRecent, type RecentResult } from './recent-searches';
import { searchQueries } from './search-api';
import { pagesForRole, type MobilePageEntry } from './search-pages';
import { resolveSearchRoute, type SearchRoute } from './search-targets';

const ALL_TAB = 'all';

const TYPE_ICONS: Record<string, LucideIcon> = {
  [Types.STUDENT]: GraduationCap,
  [Types.TEACHER]: Users,
  [Types.CLASS]: School,
  [Types.HOMEWORK]: BookMarked,
  [Types.EXAM]: ClipboardList,
  [Types.EXAM_SESSION]: ClipboardList,
  [Types.FEE_RECEIPT]: Receipt,
  [Types.LEAVE_REQUEST]: CalendarDays,
  [Types.ANNOUNCEMENT]: Megaphone,
  [Types.CART_ITEM]: ShoppingCart,
  [Types.SCHOOL]: Building2,
  [Types.SCHOOL_ADMIN]: UserCog,
  [Types.STAFF]: BadgeCheck,
  [Types.TICKET]: MessageSquare,
  [Types.ORDER]: Package,
  [Types.PRODUCT]: Tag,
  [Types.MASTER_RECORD]: Database,
};

const COLORS = {
  text: '#0f172a',
  muted: '#64748b',
  faint: '#94a3b8',
  border: '#e2e8f0',
  tile: '#f1f5f9',
  accent: '#6d28d9',
};

interface RowProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  onPress: () => void;
  actions?: { key: string; label: string; onPress: () => void }[];
}

function Row({
  icon: Icon,
  title,
  subtitle,
  onPress,
  actions = [],
}: Readonly<RowProps>) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
    >
      <View style={styles.rowIcon}>
        <Icon size={18} color={COLORS.muted} />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
        {actions.length > 0 && (
          <View style={styles.actions}>
            {actions.map(item => (
              <TouchableOpacity
                key={item.key}
                style={styles.actionChip}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={`${title}: ${item.label}`}
              >
                <Text style={styles.actionText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function SectionTitle({
  label,
  extra,
  onExtraPress,
}: Readonly<{ label: string; extra?: string; onExtraPress?: () => void }>) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{label}</Text>
      {!!extra &&
        (onExtraPress ? (
          <TouchableOpacity
            onPress={onExtraPress}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={styles.sectionLink}>{extra}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.sectionExtra}>{extra}</Text>
        ))}
    </View>
  );
}

function Message({ children }: Readonly<{ children: React.ReactNode }>) {
  return <Text style={styles.message}>{children}</Text>;
}

export default function GlobalSearchScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const user = useAuthStore(state => state.user);
  const role = user?.role?.toLowerCase();
  const userId = user?.public_id;
  const isPlatform = isPlatformRole(role);
  const isTeacher = role === USER_ROLES.TEACHER || role === USER_ROLES.EMPLOYEE;
  const isStudent = role === USER_ROLES.STUDENT || role === USER_ROLES.PARENT;

  const [query, setQuery] = useState('');
  // The search sent to the server: set by the search key, not by typing.
  const [submitted, setSubmitted] = useState('');
  const [tab, setTab] = useState(ALL_TAB);
  const [recent, setRecent] = useState<RecentResult[]>(() => getRecent(userId));
  const canSearch = isSearchable(submitted);
  const isTab = tab !== ALL_TAB;
  const typed = normaliseSearchQuery(query);
  const canSubmit = isSearchable(typed) && typed !== submitted;

  const submit = () => {
    if (!isSearchable(typed)) {
      return;
    }
    Keyboard.dismiss();
    setSubmitted(typed);
    setTab(ALL_TAB);
  };

  const result = useQuery(
    searchQueries.search({
      experience: isPlatform
        ? SearchExperience.PLATFORM
        : SearchExperience.SCHOOL,
      userId,
      q: submitted,
      modules: isTab ? tab : '',
      limit: isTab ? SEARCH_TAB_LIMIT : SEARCH_GROUP_LIMIT,
    }),
  );

  const allPages = useMemo(() => pagesForRole(role), [role]);
  const pages = useMemo(
    () => (isTab ? [] : searchPages(allPages, query, SEARCH_PAGE_LIMIT)),
    [allPages, query, isTab],
  );

  const go = (destination: SearchRoute) => {
    Keyboard.dismiss();
    (navigation.navigate as (screen: string, params?: object) => void)(
      destination.screen,
      destination.params ?? undefined,
    );
  };

  const openPage = (entry: MobilePageEntry) => {
    Keyboard.dismiss();
    const navigate = navigation.navigate as (
      screen: string,
      params?: object,
    ) => void;
    if (entry.destination.kind === 'tab') {
      navigate('Tabs', { screen: entry.destination.screen });
    } else {
      navigate(entry.destination.screen, entry.destination.params);
    }
  };

  const openResult = (
    item: Pick<SearchItem, 'id' | 'title' | 'subtitle' | 'type' | 'params'>,
    target: SearchTargetValue,
    mainTarget: SearchTargetValue,
  ) => {
    const destination = resolveSearchRoute(target, item, role);
    if (!destination) {
      return;
    }
    const entry: RecentResult = {
      key: `${item.type}:${item.id}:${mainTarget}`,
      title: item.title,
      subtitle: item.subtitle,
      type: item.type,
      target: mainTarget,
      id: item.id,
      params: item.params,
    };
    addRecent(userId, entry);
    setRecent(getRecent(userId));
    go(destination);
  };

  // Search switched off on the server: behave as page search only.
  const available = canSearch && !isSearchUnavailable(result.error);
  const isError = available && result.isError;
  const groups = available && result.data ? result.data.results : [];
  const modules = available ? (result.data?.modules ?? []) : [];
  const isLoading = canSearch && result.isFetching;
  const nothingFound =
    canSearch &&
    !isLoading &&
    !isError &&
    groups.length === 0 &&
    pages.length === 0;
  const hasQuery = !!query.trim();
  const placeholder = isPlatform
    ? SearchText.PLATFORM_PLACEHOLDER
    : isStudent
      ? SearchText.STUDENT_PLACEHOLDER
      : SearchText.SCHOOL_PLACEHOLDER;

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={SearchText.SEARCH}
        colors={isPlatform ? PLATFORM_GRADIENT : getRoleGradient(role)}
      />

      <View style={styles.searchBar}>
        <Search size={18} color={COLORS.faint} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={text => {
            setQuery(text);
            if (!text.trim()) {
              setTab(ALL_TAB);
              setSubmitted('');
            }
          }}
          onSubmitEditing={submit}
          placeholder={placeholder}
          placeholderTextColor={COLORS.faint}
          autoFocus
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          maxLength={SEARCH_MAX_LENGTH}
          accessibilityLabel={SearchText.SEARCH}
        />
        {hasQuery && (
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              setSubmitted('');
              setTab(ALL_TAB);
            }}
            accessibilityLabel={SearchText.CLEAR}
            hitSlop={8}
          >
            <X size={18} color={COLORS.faint} />
          </TouchableOpacity>
        )}
      </View>

      {modules.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabs}
          contentContainerStyle={styles.tabsContent}
          keyboardShouldPersistTaps="handled"
        >
          {[ALL_TAB, ...modules].map(module => {
            const isActive = tab === module;
            return (
              <TouchableOpacity
                key={module}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => setTab(module)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {module === ALL_TAB
                    ? SearchText.ALL
                    : (SEARCH_MODULE_LABELS[module] ?? module)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <ScrollView
        style={styles.results}
        contentContainerStyle={styles.resultsContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {!hasQuery &&
          (recent.length > 0 ? (
            <>
              <SectionTitle label={SearchText.RECENT} />
              {recent.map(entry => (
                <Row
                  key={entry.key}
                  icon={History}
                  title={entry.title}
                  subtitle={entry.subtitle}
                  onPress={() =>
                    openResult(
                      entry,
                      entry.target as SearchTargetValue,
                      entry.target as SearchTargetValue,
                    )
                  }
                />
              ))}
            </>
          ) : (
            <Message>{SearchText.TYPE_MORE}</Message>
          ))}

        {canSubmit && (
          <Row
            icon={Search}
            title={`${SearchText.SEARCH_FOR} "${typed}"`}
            onPress={submit}
          />
        )}

        {pages.length > 0 && (
          <>
            <SectionTitle label={SearchText.PAGES} />
            {pages.map(entry => (
              <Row
                key={entry.path}
                icon={entry.icon}
                title={entry.label}
                subtitle={entry.section}
                onPress={() => openPage(entry)}
              />
            ))}
          </>
        )}

        {groups.map(group => (
          <View key={group.module}>
            <SectionTitle
              label={group.label}
              extra={
                group.has_more
                  ? isTab
                    ? SearchText.MORE_IN_TAB
                    : SearchText.VIEW_ALL
                  : undefined
              }
              onExtraPress={isTab ? undefined : () => setTab(group.module)}
            />
            {group.items.map(item => {
              const actions = item.actions
                .filter(itemAction =>
                  resolveSearchRoute(itemAction.target, item, role),
                )
                .map(itemAction => ({
                  key: itemAction.key,
                  label: itemAction.label,
                  onPress: () =>
                    openResult(item, itemAction.target, item.target),
                }));
              return (
                <Row
                  key={`${group.module}:${item.id}:${item.target}`}
                  icon={TYPE_ICONS[item.type] ?? FileText}
                  title={item.title}
                  subtitle={item.subtitle}
                  onPress={() => openResult(item, item.target, item.target)}
                  actions={actions}
                />
              );
            })}
          </View>
        ))}

        {hasQuery && !isSearchable(typed) && (
          <Message>{SearchText.TYPE_MORE}</Message>
        )}
        {isLoading && groups.length === 0 && (
          <ActivityIndicator style={styles.loader} color={COLORS.accent} />
        )}
        {isError && (
          <View style={styles.errorBox}>
            <Message>{SearchText.ERROR}</Message>
            <TouchableOpacity
              onPress={() => result.refetch()}
              accessibilityRole="button"
            >
              <Text style={styles.retry}>{SearchText.RETRY}</Text>
            </TouchableOpacity>
          </View>
        )}
        {nothingFound && (
          <Message>
            {isTeacher ? SearchText.NO_RESULTS_TEACHER : SearchText.NO_RESULTS}
          </Message>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
  },
  input: { flex: 1, fontSize: 16, color: COLORS.text, paddingVertical: 0 },
  tabs: { flexGrow: 0, marginTop: 12 },
  tabsContent: { paddingHorizontal: 16, gap: 8 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.tile,
  },
  tabActive: { backgroundColor: COLORS.text },
  tabText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  tabTextActive: { color: '#ffffff' },
  results: { flex: 1 },
  resultsContent: { paddingHorizontal: 12, paddingBottom: 32 },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 18,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: COLORS.muted,
  },
  sectionExtra: { fontSize: 11, fontWeight: '600', color: COLORS.faint },
  sectionLink: { fontSize: 12, fontWeight: '700', color: COLORS.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.tile,
  },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  rowSubtitle: { marginTop: 2, fontSize: 13, color: COLORS.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  actionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
  },
  actionText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  message: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 14,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  loader: { marginTop: 24 },
  errorBox: { alignItems: 'center' },
  retry: { color: COLORS.accent, fontWeight: '700', fontSize: 14 },
});
