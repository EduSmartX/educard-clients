/**
 * Which global search a signed-in user gets: the platform console's for EduCard staff,
 * the school portal's for admins, teachers, students and parents, none otherwise
 * (school staff have no search yet).
 */
import { EDUCARD_ROLES, SearchExperience, SearchText, USER_ROLES } from '@educard/shared';
import { buildPageEntries, type SearchContext } from '@/components/search';
import type { SidebarSection } from './dashboard-sidebar';

const SCHOOL_SEARCH_ROLES: ReadonlySet<string> = new Set([
  USER_ROLES.ADMIN,
  USER_ROLES.TEACHER,
  USER_ROLES.STUDENT,
  USER_ROLES.PARENT,
]);

const STUDENT_ROLES: ReadonlySet<string> = new Set([USER_ROLES.STUDENT, USER_ROLES.PARENT]);

interface SearchContextInput {
  userId: string | undefined;
  role: string | undefined;
  /** The sidebar this user sees, already filtered; its entries become page results. */
  sections: SidebarSection[];
}

export function buildSearchContext({
  userId,
  role,
  sections,
}: SearchContextInput): SearchContext | undefined {
  if (!role) {
    return undefined;
  }
  const pages = buildPageEntries(sections);
  if (EDUCARD_ROLES.includes(role)) {
    return {
      experience: SearchExperience.PLATFORM,
      userId,
      role,
      pages,
      placeholder: SearchText.PLATFORM_PLACEHOLDER,
    };
  }
  if (!SCHOOL_SEARCH_ROLES.has(role)) {
    return undefined;
  }
  return {
    experience: SearchExperience.SCHOOL,
    userId,
    role,
    pages,
    placeholder: STUDENT_ROLES.has(role)
      ? SearchText.STUDENT_PLACEHOLDER
      : SearchText.SCHOOL_PLACEHOLDER,
    isTeacher: role === USER_ROLES.TEACHER,
  };
}
