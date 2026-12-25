/**
 * Role-based Theme Utilities
 * Provides consistent color themes across the application based on user roles
 */

export type RoleTheme = 'admin' | 'teacher' | 'parent' | 'student' | 'platform';

/** Text and controls on a coloured (dark) or white (light) header. */
export type HeaderTone = 'dark' | 'light';

/**
 * App frame: `standard` (72px header, 256px sidebar) or the compact EduCard `console`
 * (64px top bar, 184px flat sidebar, 24px page padding).
 */
export type AppLayout = 'standard' | 'console';

export interface ThemeConfig {
  layout: AppLayout;
  // Header colors
  headerBg: string;
  headerShadow: string;
  headerTone: HeaderTone;
  subtitleText: string;
  notificationRing: string;
  avatarGradient: string;
  // Sidebar active state
  sidebarActiveBg: string;
  sidebarActiveText: string;
  sidebarActiveShadow: string;
  sidebarActiveIcon: string;
  sidebarActiveBadge: string;
  // Mobile menu button
  mobileMenuBg: string;
  mobileMenuHover: string;
  mobileMenuShadow: string;
  // Main content background
  mainBgGradient: string;
  // Accent color for badges, etc.
  accentColor: string;
  accentBg: string;
}

// The coloured-header themes share these; only the platform console differs.
const DARK_HEADER = {
  layout: 'standard',
  headerTone: 'dark',
  sidebarActiveIcon: 'text-white',
  sidebarActiveBadge: 'bg-white/20 text-white',
} as const;

export const roleThemes: Record<RoleTheme, ThemeConfig> = {
  admin: {
    ...DARK_HEADER,
    // Green/Teal/Emerald theme for Admin (original colors)
    headerBg: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500',
    headerShadow: 'shadow-xl shadow-emerald-500/20',
    subtitleText: 'text-emerald-100',
    notificationRing: 'ring-emerald-600',
    avatarGradient: 'from-emerald-500 to-teal-600',
    sidebarActiveBg: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    sidebarActiveText: 'text-white',
    sidebarActiveShadow: 'shadow-md shadow-emerald-500/25',
    mobileMenuBg: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    mobileMenuHover: 'hover:from-emerald-600 hover:to-teal-600',
    mobileMenuShadow: 'shadow-lg shadow-emerald-500/25',
    mainBgGradient: 'bg-gradient-to-br from-slate-50 via-white to-emerald-50/30',
    accentColor: 'text-emerald-600',
    accentBg: 'bg-emerald-100',
  },
  teacher: {
    ...DARK_HEADER,
    // Blue/Indigo theme for Teacher
    headerBg: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600',
    headerShadow: 'shadow-xl shadow-blue-500/20',
    subtitleText: 'text-blue-100',
    notificationRing: 'ring-blue-600',
    avatarGradient: 'from-blue-500 to-indigo-600',
    sidebarActiveBg: 'bg-gradient-to-r from-blue-600 to-indigo-600',
    sidebarActiveText: 'text-white',
    sidebarActiveShadow: 'shadow-md shadow-blue-500/25',
    mobileMenuBg: 'bg-gradient-to-r from-blue-600 to-indigo-600',
    mobileMenuHover: 'hover:from-blue-700 hover:to-indigo-700',
    mobileMenuShadow: 'shadow-lg shadow-blue-500/25',
    mainBgGradient: 'bg-gradient-to-br from-slate-50 via-white to-blue-50/30',
    accentColor: 'text-blue-600',
    accentBg: 'bg-blue-100',
  },
  parent: {
    ...DARK_HEADER,
    // Purple/Violet theme for Parent
    headerBg: 'bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600',
    headerShadow: 'shadow-xl shadow-violet-500/20',
    subtitleText: 'text-violet-100',
    notificationRing: 'ring-violet-600',
    avatarGradient: 'from-violet-500 to-purple-600',
    sidebarActiveBg: 'bg-gradient-to-r from-violet-600 to-purple-600',
    sidebarActiveText: 'text-white',
    sidebarActiveShadow: 'shadow-md shadow-violet-500/25',
    mobileMenuBg: 'bg-gradient-to-r from-violet-600 to-purple-600',
    mobileMenuHover: 'hover:from-violet-700 hover:to-purple-700',
    mobileMenuShadow: 'shadow-lg shadow-violet-500/25',
    mainBgGradient: 'bg-gradient-to-br from-slate-50 via-white to-violet-50/30',
    accentColor: 'text-violet-600',
    accentBg: 'bg-violet-100',
  },
  student: {
    ...DARK_HEADER,
    // Light Green/Lime theme for Student
    headerBg: 'bg-gradient-to-r from-lime-500 via-green-500 to-emerald-500',
    headerShadow: 'shadow-xl shadow-lime-500/20',
    subtitleText: 'text-lime-100',
    notificationRing: 'ring-lime-600',
    avatarGradient: 'from-lime-500 to-green-600',
    sidebarActiveBg: 'bg-gradient-to-r from-lime-500 to-green-500',
    sidebarActiveText: 'text-white',
    sidebarActiveShadow: 'shadow-md shadow-lime-500/25',
    mobileMenuBg: 'bg-gradient-to-r from-lime-500 to-green-500',
    mobileMenuHover: 'hover:from-lime-600 hover:to-green-600',
    mobileMenuShadow: 'shadow-lg shadow-lime-500/25',
    mainBgGradient: 'bg-gradient-to-br from-slate-50 via-white to-lime-50/30',
    accentColor: 'text-lime-600',
    accentBg: 'bg-lime-100',
  },
  platform: {
    // EduCard console: white chrome, teal navigation, violet accents
    layout: 'console',
    // A soft teal-to-lavender wash; the top bar draws its own accent line.
    headerBg: 'bg-[linear-gradient(90deg,#f0fdfa_0%,#ffffff_35%,#ffffff_65%,#f5f3ff_100%)]',
    headerShadow: 'shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
    headerTone: 'light',
    subtitleText: 'text-slate-500',
    notificationRing: 'ring-white',
    avatarGradient: 'from-violet-500 to-teal-500',
    sidebarActiveBg:
      'bg-[linear-gradient(90deg,#e6faf6_0%,#f3efff_100%)] border-l-[3px] border-teal-600',
    sidebarActiveText: 'text-teal-700 font-semibold',
    sidebarActiveShadow: '',
    sidebarActiveIcon: 'text-teal-600',
    sidebarActiveBadge: 'bg-teal-100 text-teal-700',
    mobileMenuBg: 'bg-gradient-to-r from-teal-600 to-violet-600',
    mobileMenuHover: 'hover:from-teal-700 hover:to-violet-700',
    mobileMenuShadow: 'shadow-lg shadow-violet-500/20',
    // Soft teal (top-left) and lavender (top-right) glows over the page grey.
    mainBgGradient:
      'bg-[radial-gradient(900px_380px_at_0%_0%,rgba(204,251,241,0.55),transparent_65%),radial-gradient(1100px_420px_at_100%_0%,rgba(237,233,254,0.7),transparent_65%),linear-gradient(#f8fafc,#f8fafc)]',
    accentColor: 'text-violet-600',
    accentBg: 'bg-violet-50',
  },
};

/**
 * Helper function to determine role theme from userRole string. "EduCard" is checked before
 * "admin", as "EduCard Admin" is the console, not a school admin; anything unknown gets the
 * admin theme.
 */
export function getRoleTheme(userRole?: string): RoleTheme {
  const role = userRole?.toLowerCase() || '';

  if (role.includes('educard')) {
    return 'platform';
  }
  if (role.includes('admin') || role.includes('administrator')) {
    return 'admin';
  }
  if (role.includes('teacher') || role.includes('staff') || role.includes('employee')) {
    return 'teacher';
  }
  if (role.includes('parent') || role.includes('guardian')) {
    return 'parent';
  }
  if (role.includes('student')) {
    return 'student';
  }

  return 'admin';
}

/**
 * Get the theme config for a given user role
 */
export function getThemeConfig(userRole?: string): ThemeConfig {
  return roleThemes[getRoleTheme(userRole)];
}
