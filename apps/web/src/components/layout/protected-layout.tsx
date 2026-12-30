import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { DashboardHeader } from './dashboard-header';
import { DashboardLayout } from './dashboard-layout';
import { filterSidebarSections } from './dashboard-sidebar';
import { buildSearchContext } from './search-context';
import { useAuth } from '../../hooks/use-auth';
import { AppErrorBoundary } from '@/components/common/app-error-boundary';
import { AppErrorScreen } from '@/components/common/app-error-screen';
import { APP_ERROR_TEXT } from '@/constants/app-config';
import { authApi } from '@/lib/api/auth-api';
import { useStorageListener } from '@/hooks/use-storage-listener';
import { getSidebarConfig } from '@/lib/utils/sidebar-utils';
import { formatRole } from '@/lib/utils/auth-utils';
import { ROUTES, USER_ROLES } from '@/constants';
import { useMyProfilePhoto } from '@/features/profile/hooks/queries';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { getThemeConfig } from '@/lib/utils/theme-utils';
import { cn } from '@/lib/utils';
import { useTeacherManagementContext } from '@/features/leave/hooks/use-teacher-management-context';
import { useIdCardStatus } from '@/features/store/hooks/use-store';
import { useWebPushSession } from '@/features/notifications/hooks/use-web-push';
import { tokenManager } from '@/lib/token-manager';
import { CriticalOperationProvider } from '@/providers/critical-operation-provider';

/**
 * Protected Layout - Wraps all authenticated pages with header and sidebar.
 * Redirects unauthenticated users and listens for cross-tab logout events.
 * Login is told where they were going (e.g. a scanned shipment QR) so it can return there.
 * "ID Card Review" shows only once the school has an approved ID card design. The profile
 * photo from the attachments API beats user.profile_image from login, students see their
 * class next to their role, and a role this app does not know gets a neutral message,
 * never the admin portal. Browser push registers here once per session.
 */
export function ProtectedLayout() {
  const { user, organization } = useAuth();
  const { data: profilePhoto } = useMyProfilePhoto();
  const { data: managementContext } = useTeacherManagementContext();
  const canSeeIdCards = user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.TEACHER;
  const { data: hasApprovedIdCard = false } = useIdCardStatus(
    canSeeIdCards && tokenManager.isAuthenticated()
  );
  const location = useLocation();

  useStorageListener();
  useWebPushSession(tokenManager.isAuthenticated() ? user?.public_id : undefined);

  if (!tokenManager.isAuthenticated() || !user) {
    return (
      <Navigate
        to={ROUTES.AUTH.LOGIN}
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  if (user.force_password_reset && location.pathname !== ROUTES.SET_NEW_PASSWORD) {
    return <Navigate to={ROUTES.SET_NEW_PASSWORD} replace />;
  }

  const userRoleFormatted = formatRole(user?.role);
  const theme = getThemeConfig(userRoleFormatted);

  const avatarUrl = getMediaUrl(profilePhoto?.thumbnail_url) || user?.profile_image;

  const isAdmin = user?.role === USER_ROLES.ADMIN;
  const isSupervisor = isAdmin || managementContext?.can_review_requests || false;
  const isClassTeacher = isAdmin || (managementContext?.class_teacher_for?.length ?? 0) > 0;
  const isStudent = user?.role === USER_ROLES.STUDENT;

  const displayRole =
    isStudent && user?.class_name ? `${userRoleFormatted} • ${user.class_name}` : userRoleFormatted;

  const sidebarSections = getSidebarConfig();
  if (sidebarSections.length === 0) {
    return (
      <AppErrorScreen
        title={APP_ERROR_TEXT.unknownRoleTitle}
        message={APP_ERROR_TEXT.unknownRoleMessage}
        actionLabel={APP_ERROR_TEXT.logOut}
        onAction={() => void authApi.logoutAndRedirect()}
      />
    );
  }
  const search = buildSearchContext({
    userId: user.public_id,
    role: user.role,
    sections: filterSidebarSections(sidebarSections, {
      isSupervisor,
      isClassTeacher,
      hasApprovedIdCard,
    }),
  });

  return (
    <CriticalOperationProvider>
      <div className={cn('min-h-screen', theme.mainBgGradient)}>
        <DashboardHeader
          organizationName={organization?.name}
          organizationLabel={isStudent ? 'School' : undefined}
          organizationLogo={organization?.logo}
          userName={user?.full_name || user?.username}
          username={user?.username}
          userRole={displayRole}
          userAvatar={avatarUrl}
          showSwitchProfile={isStudent}
          search={search}
        />

        <DashboardLayout
          sidebarSections={sidebarSections}
          userRole={userRoleFormatted}
          isSupervisor={isSupervisor}
          isClassTeacher={isClassTeacher}
          hasApprovedIdCard={hasApprovedIdCard}
        >
          {/* The search results page reads who is searching from here. */}
          <AppErrorBoundary key={location.pathname} fullScreen={false}>
            <Outlet context={search} />
          </AppErrorBoundary>
        </DashboardLayout>
      </div>
    </CriticalOperationProvider>
  );
}
