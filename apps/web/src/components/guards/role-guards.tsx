/**
 * Role-based route guards
 *
 * These components protect routes based on user roles.
 * Redirect unauthorized users to their own dashboard (or login).
 */

import { Navigate, Outlet, useOutletContext } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { useRole } from '@/hooks/use-role';
import { ROUTES } from '@/constants/app-config';
import { hasRouteRole } from '@educard/shared';
import { getDashboardRoute } from '@/lib/utils/auth-utils';

/** Send the user to their own role's dashboard, or to login without a known role. */
function RedirectHome() {
  const { user } = useAuth();
  const home = getDashboardRoute(user?.role);
  return <Navigate to={home === '/' ? ROUTES.AUTH.LOGIN : home} replace />;
}

/**
 * Render the nested routes when `allowed`, otherwise redirect home. The layout's outlet
 * context (e.g. who is searching, for the search results page) is passed on through.
 */
function Guard({ allowed }: Readonly<{ allowed: boolean }>) {
  const { isLoading } = useRole();
  const context = useOutletContext();
  if (isLoading) {
    return <div>Loading...</div>;
  }
  return allowed ? <Outlet context={context} /> : <RedirectHome />;
}

/** RolesRoute - Only the given roles (a ROUTE_ROLES list); everyone else goes to their dashboard. */
export function RolesRoute({ roles }: Readonly<{ roles: readonly string[] }>) {
  const { user } = useAuth();
  return <Guard allowed={hasRouteRole(user?.role, roles)} />;
}

/** AdminRoute - Only allow the school Admin role. */
export function AdminRoute() {
  const { isAdmin } = useRole();
  return <Guard allowed={isAdmin} />;
}

/** EmployeeRoute - Only allow Employee roles (Teacher/Staff). */
export function EmployeeRoute() {
  const { isEmployee } = useRole();
  return <Guard allowed={isEmployee} />;
}

/**
 * ParentRoute - Allow Student role
 *
 * Student accounts reuse the Parent portal UI - there is no Parent role
 * or dedicated Student role UI; there is only the Student role, whose
 * accounts are logged into by parents/guardians on their child's behalf.
 */
export function ParentRoute() {
  const { isStudent } = useRole();
  return <Guard allowed={isStudent} />;
}

/**
 * StudentRoute - Only allow Student role
 *
 * Guards the dedicated Student Portal (`/student/*`) pages. Distinct from
 * `ParentRoute`, which guards the earlier parent-facing dashboard reused by
 * student accounts. Redirects non-student users to their respective dashboards.
 */
export function StudentRoute() {
  return <ParentRoute />;
}

/** PlatformRoute - EduCard staff (admins and agents) only: the platform console. */
export function PlatformRoute() {
  const { isPlatformUser } = useRole();
  return <Guard allowed={isPlatformUser} />;
}

/** PlatformAdminRoute - EduCard admins only (staff, masters, store catalog). */
export function PlatformAdminRoute() {
  const { isEducardAdmin } = useRole();
  return <Guard allowed={isEducardAdmin} />;
}

/** PlatformTechRoute - EduCard admins and engineers (background task records). */
export function PlatformTechRoute() {
  const { isEducardAdmin, isEducardEngineer } = useRole();
  return <Guard allowed={isEducardAdmin || isEducardEngineer} />;
}

/**
 * RoleBasedRedirect - Redirect to appropriate dashboard based on role
 * Used for the root protected route
 */
export function RoleBasedRedirect() {
  return <RedirectHome />;
}
