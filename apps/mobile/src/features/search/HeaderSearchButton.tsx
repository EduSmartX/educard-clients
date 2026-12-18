/**
 * Search button for a home screen's gradient header; opens global search. Renders
 * nothing for users without search (school staff).
 */

import { isPlatformRole, SearchText, USER_ROLES } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { Search } from 'lucide-react-native';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { useAuthStore } from '@/lib/auth-store';
import type { SharedStackNavigation } from '@/navigation/types';

const SCHOOL_SEARCH_ROLES: readonly string[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.TEACHER,
  USER_ROLES.EMPLOYEE,
  USER_ROLES.STUDENT,
  USER_ROLES.PARENT,
];

/** Whether this role has global search. */
export function canUseSearch(role: string | undefined): boolean {
  const normalized = role?.toLowerCase();
  return (
    isPlatformRole(normalized) || SCHOOL_SEARCH_ROLES.includes(normalized ?? '')
  );
}

export function HeaderSearchButton() {
  const navigation = useNavigation<SharedStackNavigation>();
  const role = useAuthStore(state => state.user?.role);
  if (!canUseSearch(role)) {
    return null;
  }
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => navigation.navigate('GlobalSearch')}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={SearchText.SEARCH}
    >
      <Search size={20} color="#ffffff" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
