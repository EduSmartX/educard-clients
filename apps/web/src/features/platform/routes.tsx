/**
 * EduCard platform console routes (/platform/*), mounted inside the protected layout.
 * Called as a function (not rendered as a component) so React Router sees plain <Route>s.
 */
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ROUTES } from '@/constants/app-config';

const PlatformRoute = lazy(() =>
  import('@/components/guards/role-guards').then((m) => ({ default: m.PlatformRoute }))
);
const PlatformAdminRoute = lazy(() =>
  import('@/components/guards/role-guards').then((m) => ({ default: m.PlatformAdminRoute }))
);
const PlatformTechRoute = lazy(() =>
  import('@/components/guards/role-guards').then((m) => ({ default: m.PlatformTechRoute }))
);

const DashboardPage = lazy(() => import('./pages/platform-dashboard-page'));
const OrganizationsPage = lazy(() => import('./pages/organizations-page'));
const OrganizationDetailPage = lazy(() => import('./pages/organization-detail-page'));
const SchoolAdminPage = lazy(() => import('./pages/school-admin-page'));
const FeedbackPage = lazy(() => import('./pages/feedback-page'));
const FeedbackDetailPage = lazy(() => import('./pages/feedback-detail-page'));
const OrdersPage = lazy(() => import('./pages/orders-page'));
const OrderDetailPage = lazy(() => import('./pages/order-detail-page'));
const OrderLinePage = lazy(() => import('./pages/order-line-page'));
const ShipmentLabelPage = lazy(() => import('./pages/shipment-label-page'));
const StaffPage = lazy(() => import('./pages/staff-page'));
const StaffEditorPage = lazy(() => import('./pages/staff-editor-page'));
const MastersPage = lazy(() => import('./pages/masters-page'));
const MasterRecordPage = lazy(() => import('./pages/master-record-page'));
const StoreCatalogPage = lazy(() => import('./pages/store-catalog-page'));
const ProductEditorPage = lazy(() => import('./pages/product-editor-page'));
const DesignEditorPage = lazy(() => import('./pages/design-editor-page'));
const DesignRequestPage = lazy(() => import('./pages/design-request-page'));
const DesignRequestsPage = lazy(() => import('./pages/design-requests-page'));
const BackgroundTasksPage = lazy(() => import('./pages/background-tasks-page'));
const ReviewsPage = lazy(() => import('./pages/reviews-page'));

const P = ROUTES.PLATFORM;

export function renderPlatformRoutes() {
  return (
    <Route path="/platform" element={<PlatformRoute />}>
      <Route index element={<Navigate to={P.DASHBOARD} replace />} />
      {/* EduCard admins and agents (agents: their own schools, read-only store) */}
      <Route path={P.DASHBOARD} element={<DashboardPage />} />
      <Route path={P.ORGANIZATIONS} element={<OrganizationsPage />} />
      <Route path={P.ORGANIZATION} element={<OrganizationDetailPage />} />
      <Route path={P.SCHOOL_ADMIN} element={<SchoolAdminPage />} />
      <Route path={P.FEEDBACK} element={<FeedbackPage />} />
      <Route path={P.FEEDBACK_TICKET} element={<FeedbackDetailPage />} />
      <Route path={P.ORDERS} element={<OrdersPage />} />
      <Route path={P.ORDER} element={<OrderDetailPage />} />
      <Route path={P.ORDER_LINE} element={<OrderLinePage />} />
      <Route path={P.SHIPMENT_LABEL} element={<ShipmentLabelPage />} />
      <Route path={P.DESIGN_REQUESTS} element={<DesignRequestsPage />} />
      <Route path={P.DESIGN_REQUEST} element={<DesignRequestPage />} />
      {/* Admins manage all staff; agents see their own team read-only */}
      <Route path={P.STAFF} element={<StaffPage />} />

      {/* EduCard admins only */}
      <Route element={<PlatformAdminRoute />}>
        <Route path={P.STAFF_NEW} element={<StaffEditorPage />} />
        <Route path={P.STAFF_MEMBER} element={<StaffEditorPage />} />
        <Route path={P.MASTERS} element={<MastersPage />} />
        <Route path={P.MASTER_NEW} element={<MasterRecordPage />} />
        <Route path={P.MASTER_RECORD} element={<MasterRecordPage />} />
        <Route path={P.CATALOG} element={<StoreCatalogPage />} />
        <Route path={P.PRODUCT_NEW} element={<ProductEditorPage />} />
        <Route path={P.PRODUCT} element={<ProductEditorPage />} />
        <Route path={P.DESIGN_NEW} element={<DesignEditorPage />} />
        <Route path={P.DESIGN} element={<DesignEditorPage />} />
        <Route path={P.REVIEWS} element={<ReviewsPage />} />
      </Route>

      {/* EduCard admins and engineers */}
      <Route element={<PlatformTechRoute />}>
        <Route path={P.BACKGROUND_TASKS} element={<BackgroundTasksPage />} />
      </Route>
    </Route>
  );
}
