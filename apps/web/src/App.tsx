import { Routes, Route, Navigate, matchPath, useLocation } from 'react-router-dom';
import { APP_ERROR_TEXT, ROUTES } from './constants/app-config';
import { ROUTE_ROLES } from '@educard/shared';

// Lazy load pages for better performance
import { lazy, Suspense } from 'react';
import { AppErrorScreen } from './components/common/app-error-screen';
import { PageLoader } from './components/ui/loading-spinner';
import { useAuthInit } from './hooks/use-auth-init';
import { useKeyboardFieldVisibility } from './hooks/use-keyboard-field-visibility';

// Protected Layout - Renders header once for all authenticated pages
import { ProtectedLayout } from './components/layout/protected-layout';
// EduCard platform console routes (pages inside are lazy loaded)
import { renderPlatformRoutes } from './features/platform/routes';

// Public pages
const HomePage = lazy(() => import('./pages/home-page'));

// Auth pages
const LoginPage = lazy(() => import('./features/auth/pages/login-page'));
const SignupPage = lazy(() => import('./features/auth/pages/signup-page'));
const RegistrationSuccessPage = lazy(
  () => import('./features/auth/pages/registration-success-page')
);
const ForgotPasswordPage = lazy(() => import('./features/auth/pages/forgot-password-page'));
const VerifyEmailPage = lazy(() => import('./pages/verify-email-page'));
const VerifyIdCardPage = lazy(() => import('./pages/verify-id-card-page'));
const OrganizationNotApprovedPage = lazy(
  () => import('./features/auth/pages/organization-not-approved-page')
);
const SelectProfilePage = lazy(() => import('./features/auth/pages/select-profile-page'));
const SetNewPasswordPage = lazy(() => import('./features/auth/pages/set-new-password-page'));

// Role-based route guards
const AdminRoute = lazy(() =>
  import('./components/guards/role-guards').then((m) => ({ default: m.AdminRoute }))
);
const EmployeeRoute = lazy(() =>
  import('./components/guards/role-guards').then((m) => ({ default: m.EmployeeRoute }))
);
const ParentRoute = lazy(() =>
  import('./components/guards/role-guards').then((m) => ({ default: m.ParentRoute }))
);
const StudentRoute = lazy(() =>
  import('./components/guards/role-guards').then((m) => ({ default: m.StudentRoute }))
);
const RolesRoute = lazy(() =>
  import('./components/guards/role-guards').then((m) => ({ default: m.RolesRoute }))
);

// Role-specific dashboards
const AdminDashboardPage = lazy(
  () => import('./features/admin/dashboard/pages/admin-dashboard-page')
);
const EmployeeDashboardPage = lazy(
  () => import('./features/employee/dashboard/pages/employee-dashboard-page')
);
const EmployeeTeachersPage = lazy(() => import('./features/employee/pages/employee-teachers-page'));
const EmployeeClassesPage = lazy(() => import('./features/employee/pages/employee-classes-page'));
const ParentDashboardPage = lazy(
  () => import('./features/parent/dashboard/pages/parent-dashboard-page')
);
const StudentDashboardPage = lazy(
  () => import('./features/student/dashboard/pages/student-dashboard-page')
);
const StudentAttendancePage = lazy(
  () => import('./features/student/attendance/student-attendance-page')
);
const StudentTimetablePage = lazy(
  () => import('./features/student/timetable/student-timetable-page')
);
const StudentHomeworkPage = lazy(() => import('./features/student/homework/student-homework-page'));
const StudentHomeworkDetailPage = lazy(
  () => import('./features/student/homework/homework-detail-page')
);
const StudentExamsPage = lazy(() => import('./features/student/exams/student-exams-page'));
const StudentFeePage = lazy(() => import('./features/student/fee/student-fee-page'));
const StudentLeavePage = lazy(() => import('./features/student/leave/student-leave-page'));
const StudentAnnouncementsPage = lazy(
  () => import('./features/student/announcements/student-announcements-page')
);
const StudentAnnouncementDetailPage = lazy(
  () => import('./features/student/announcements/student-announcement-detail-page')
);

// Student pages
const StudentsListPage = lazy(() => import('./features/students/pages/students-list-page'));
const StudentFormPage = lazy(() => import('./features/students/pages/student-form-page'));
const IdCardReviewPage = lazy(() => import('./features/students/pages/id-card-review-page'));
const ClassPasswordsPage = lazy(() => import('./features/students/pages/class-passwords-page'));

// Teachers pages
const TeachersPage = lazy(() =>
  import('./features/teachers/pages').then((m) => ({ default: m.TeachersPage }))
);
const TeacherFormPage = lazy(() => import('./features/teachers/pages/teacher-form-page'));

// Classes pages
const ClassesPage = lazy(() =>
  import('./features/classes/pages').then((m) => ({ default: m.ClassesPage }))
);
const ClassFormPage = lazy(() => import('./features/classes/pages/class-form-page'));

// Organization pages
const OrganizationSettingsPage = lazy(() =>
  import('./features/organizations/pages/organization-settings-page').then((m) => ({
    default: m.default,
  }))
);

// Subjects pages
const SubjectsPage = lazy(() =>
  import('./features/subjects/pages').then((m) => ({ default: m.SubjectsPage }))
);
const SubjectFormPage = lazy(() => import('./features/subjects/pages/subject-form-page'));

// Leave management - Unified page with layout
const LeaveLayout = lazy(() =>
  import('./features/leave/layouts/leave-layout').then((m) => ({ default: m.LeaveLayout }))
);
const LeaveAllocationsPage = lazy(() => import('./features/leave/pages/leave-allocations-page'));
const LeaveDashboardPage = lazy(() => import('./features/leave/pages/leave-dashboard-page'));
const LeaveRequestFormPage = lazy(() => import('./features/leave/pages/leave-request-form-page'));
const LeaveRequestReviewsPage = lazy(
  () => import('./features/leave/pages/leave-request-reviews-page')
);
const ManageLeaveBalances = lazy(() => import('./features/leave/components/manage-leave-balances'));

// Attendance pages
const MarkAttendancePage = lazy(() =>
  import('./features/attendance/pages/mark-attendance-page').then((m) => ({
    default: m.MarkAttendancePage,
  }))
);
const AttendanceSummaryPage = lazy(() =>
  import('./features/attendance/pages/attendance-summary-page').then((m) => ({
    default: m.AttendanceSummaryPage,
  }))
);
const MonthlyAttendanceReportPage = lazy(() =>
  import('./features/attendance/pages/monthly-report-page').then((m) => ({
    default: m.MonthlyAttendanceReportPage,
  }))
);
const AttendanceReportPage = lazy(() =>
  import('./features/attendance/pages/attendance-report-page').then((m) => ({
    default: m.AttendanceReportPage,
  }))
);
const EmployeeTimesheetPage = lazy(() =>
  import('./features/attendance/pages/employee-timesheet-page').then((m) => ({
    default: m.EmployeeTimesheetPage,
  }))
);
const EmployeeTimesheetSubmitPage = lazy(() =>
  import('./features/attendance/pages/employee-timesheet-submit-page').then((m) => ({
    default: m.EmployeeTimesheetSubmitPage,
  }))
);
const TimesheetApprovalsPage = lazy(
  () => import('./features/attendance/pages/timesheet-approvals-page')
);

// Exams & Marks: one file per page, so opening one exam page loads only that page's code.
const ExamSessionsPage = lazy(() =>
  import('./features/exams/pages/exam-sessions-page').then((m) => ({
    default: m.ExamSessionsPage,
  }))
);
const ExamsListPage = lazy(() =>
  import('./features/exams/pages/exams-list-page').then((m) => ({ default: m.ExamsListPage }))
);
const ExamSchedulePage = lazy(() =>
  import('./features/exams/pages/exam-schedule-page').then((m) => ({
    default: m.ExamSchedulePage,
  }))
);
const ExamStatusControlPage = lazy(() =>
  import('./features/exams/pages/exam-status-control-page').then((m) => ({
    default: m.ExamStatusControlPage,
  }))
);
const ExamSessionFormPage = lazy(() =>
  import('./features/exams/pages/exam-session-form-page').then((m) => ({
    default: m.ExamSessionFormPage,
  }))
);
const ExamFormPage = lazy(() =>
  import('./features/exams/pages/exam-form-page').then((m) => ({ default: m.ExamFormPage }))
);
const BulkExamCreatePage = lazy(() =>
  import('./features/exams/pages/bulk-exam-create-page').then((m) => ({
    default: m.BulkExamCreatePage,
  }))
);
const MarksOverviewPage = lazy(() =>
  import('./features/exams/pages/marks-overview-page').then((m) => ({
    default: m.MarksOverviewPage,
  }))
);
const MarksEntryPage = lazy(() =>
  import('./features/exams/pages/marks-entry-page').then((m) => ({ default: m.MarksEntryPage }))
);

// Preferences
const PreferencesPage = lazy(() => import('./features/preferences/pages/preferences-page'));

// Holidays
const HolidayCalendarPage = lazy(() => import('./pages/holidays-page'));

// Exceptional Work Policy
const ExceptionalWorkPage = lazy(() => import('./pages/exceptional-work-page'));

// Timetable
const ClassTimetablePage = lazy(() => import('./features/timetable/pages/class-timetable-page'));
const TimetableSetupPage = lazy(() => import('./features/timetable/pages/timetable-setup-page'));
const TimetableViewPage = lazy(() => import('./features/timetable/pages/timetable-view-page'));
const TimetableOverridePage = lazy(
  () => import('./features/timetable/pages/timetable-override-page')
);

// Homework
const HomeworkListPage = lazy(() => import('./features/homework/pages/homework-list-page'));
const HomeworkCreatePage = lazy(() => import('./features/homework/pages/homework-create-page'));
const HomeworkDetailPage = lazy(() => import('./features/homework/pages/homework-detail-page'));
const HomeworkFormPage = lazy(() => import('./features/homework/pages/homework-form-page'));
const HomeworkSubmissionsPage = lazy(
  () => import('./features/homework/pages/homework-submissions-page')
);
const SubmissionReviewPage = lazy(() => import('./features/homework/pages/submission-review-page'));

// Announcements
const AnnouncementsEmailPage = lazy(
  () => import('./features/announcements/pages/announcements-email-page')
);
const AnnouncementsSmsPage = lazy(
  () => import('./features/announcements/pages/announcements-sms-page')
);
const AnnouncementDetailPage = lazy(
  () => import('./features/announcements/pages/announcement-detail-page')
);
const SearchResultsPage = lazy(() => import('./components/search/search-results-page'));
const RecipientAnnouncementsPage = lazy(
  () => import('./features/announcements/pages/recipient-announcements-page')
);
const RecipientAnnouncementDetailPage = lazy(
  () => import('./features/announcements/pages/recipient-announcement-detail-page')
);

// Fee Management
const FeeDashboardPage = lazy(() =>
  import('./features/fee/admin/pages/fee-dashboard-page').then((m) => ({
    default: m.FeeDashboardPage,
  }))
);
const FeeStructuresPage = lazy(() =>
  import('./features/fee/admin/pages/fee-structures-page').then((m) => ({
    default: m.FeeStructuresPage,
  }))
);
const CreateFeeStructurePage = lazy(() =>
  import('./features/fee/admin/pages/create-fee-structure-page').then((m) => ({
    default: m.CreateFeeStructurePage,
  }))
);
const EditFeeStructurePage = lazy(() =>
  import('./features/fee/admin/pages/edit-fee-structure-page').then((m) => ({
    default: m.EditFeeStructurePage,
  }))
);
const StudentFeesPage = lazy(() =>
  import('./features/fee/admin/pages/student-fees-page').then((m) => ({
    default: m.StudentFeesPage,
  }))
);
const StudentFeeDetailPage = lazy(() =>
  import('./features/fee/admin/pages/student-fee-detail-page').then((m) => ({
    default: m.StudentFeeDetailPage,
  }))
);
const StudentFeeEditPage = lazy(() =>
  import('./features/fee/admin/pages/student-fee-edit-page').then((m) => ({
    default: m.StudentFeeEditPage,
  }))
);
const StudentFeeComponentRequestsPage = lazy(() =>
  import('./features/fee/admin/pages/student-fee-component-requests-page').then((m) => ({
    default: m.StudentFeeComponentRequestsPage,
  }))
);
const FeePaymentsPage = lazy(() =>
  import('./features/fee/admin/pages/payments-page').then((m) => ({
    default: m.PaymentsPage,
  }))
);
const FeeStructureDetailPage = lazy(() =>
  import('./features/fee/admin/pages/fee-structure-detail-page').then((m) => ({
    default: m.FeeStructureDetailPage,
  }))
);
const RecordPaymentPage = lazy(() =>
  import('./features/fee/admin/pages/record-payment-page').then((m) => ({
    default: m.RecordPaymentPage,
  }))
);

// Profile
const ProfilePage = lazy(() => import('./features/profile/pages/profile-page'));

// Notifications
const NotificationsPage = lazy(() => import('./features/notifications/pages/notifications-page'));
const NotificationSettingsPage = lazy(
  () => import('./features/notifications/pages/notification-settings-page')
);

// Feedback
const FeedbackPage = lazy(() => import('./features/feedback/pages/feedback-page'));
const FeedbackDetailPage = lazy(() => import('./features/feedback/pages/feedback-detail-page'));

// Store
const StoreCatalogPage = lazy(() => import('./features/store/pages/store-catalog-page'));
const StoreCartPage = lazy(() => import('./features/store/pages/store-cart-page'));
const StoreOrderPage = lazy(() => import('./features/store/pages/store-order-page'));
const StoreIdCardUploadPage = lazy(
  () => import('./features/store/pages/store-id-card-upload-page')
);
const StoreIdCardRequestPage = lazy(
  () => import('./features/store/pages/store-id-card-request-page')
);
const StoreProductSetupPage = lazy(() => import('./features/store/pages/store-product-setup-page'));
const StoreProofsPage = lazy(() => import('./features/store/pages/store-proofs-page'));
const StoreProofReviewPage = lazy(() => import('./features/store/pages/store-proof-review-page'));
const StoreOrdersPage = lazy(() => import('./features/store/pages/store-orders-page'));
const StoreSetupPage = lazy(() => import('./features/store/pages/store-setup-page'));
const ShipmentTrackingPage = lazy(() => import('./features/store/pages/shipment-tracking-page'));

// Coming Soon
const ComingSoonPage = lazy(() => import('./pages/coming-soon-page'));

// Public legal / Play Store required pages
const PrivacyPolicyPage = lazy(() => import('./pages/privacy-policy-page'));
const TermsOfServicePage = lazy(() => import('./pages/terms-of-service-page'));
const ContactPage = lazy(() => import('./pages/contact-page'));
const AccountDeletionPage = lazy(() => import('./pages/account-deletion-page'));

function App() {
  const { isReady, unreachable, retry } = useAuthInit();
  const { pathname } = useLocation();
  useKeyboardFieldVisibility();

  // The public ID card check needs no sign-in, so it never waits for (or fails with) it.
  if (matchPath(ROUTES.VERIFY_ID_CARD, pathname)) {
    return (
      <div className="bg-background min-h-screen font-sans antialiased">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path={ROUTES.VERIFY_ID_CARD} element={<VerifyIdCardPage />} />
          </Routes>
        </Suspense>
      </div>
    );
  }

  if (unreachable) {
    return (
      <AppErrorScreen
        title={APP_ERROR_TEXT.unreachableTitle}
        message={APP_ERROR_TEXT.unreachableMessage}
        actionLabel={APP_ERROR_TEXT.retry}
        onAction={retry}
      />
    );
  }

  if (!isReady) {
    return <PageLoader />;
  }

  return (
    <div className="bg-background min-h-screen font-sans antialiased">
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/account-deletion" element={<AccountDeletionPage />} />
          <Route path={ROUTES.AUTH.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.AUTH.SIGNUP} element={<SignupPage />} />
          <Route path={ROUTES.AUTH.REGISTRATION_SUCCESS} element={<RegistrationSuccessPage />} />
          <Route path={ROUTES.AUTH.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.AUTH.VERIFY_EMAIL} element={<VerifyEmailPage />} />
          {/* Backward compatibility: redirect /verify-email to /auth/verify-email */}
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path={ROUTES.VERIFY_ID_CARD} element={<VerifyIdCardPage />} />
          <Route
            path={ROUTES.AUTH.ORGANIZATION_NOT_APPROVED}
            element={<OrganizationNotApprovedPage />}
          />
          <Route path={ROUTES.AUTH.SELECT_PROFILE} element={<SelectProfilePage />} />
          <Route path={ROUTES.SET_NEW_PASSWORD} element={<SetNewPasswordPage />} />

          {/* Protected Routes - Header rendered once in ProtectedLayout */}
          <Route element={<ProtectedLayout />}>
            {/* Role-based Dashboard Routes */}
            <Route path="/admin" element={<AdminRoute />}>
              <Route path="dashboard" element={<AdminDashboardPage />} />
            </Route>

            {/* EduCard platform console (EduCard admins and agents) */}
            {renderPlatformRoutes()}

            <Route path="/employee" element={<EmployeeRoute />}>
              <Route path="dashboard" element={<EmployeeDashboardPage />} />
              <Route path="announcements" element={<RecipientAnnouncementsPage />} />
              <Route path="announcements/:id" element={<RecipientAnnouncementDetailPage />} />
              <Route path="holidays" element={<HolidayCalendarPage />} />
              <Route path="exceptional-work" element={<ExceptionalWorkPage />} />
              <Route path="leave/dashboard" element={<LeaveDashboardPage />} />

              {/* Teachers only: the backend refuses school staff here */}
              <Route element={<RolesRoute roles={ROUTE_ROLES.ADMIN_TEACHER} />}>
                <Route path="teachers" element={<EmployeeTeachersPage />} />
                <Route path="teachers/:id" element={<TeacherFormPage />} />
                <Route path="classes-list" element={<EmployeeClassesPage />} />

                <Route path="attendance/mark" element={<MarkAttendancePage />} />
                <Route path="attendance/summary" element={<AttendanceSummaryPage />} />
                <Route path="attendance/report" element={<AttendanceReportPage />} />
                <Route path="attendance/monthly" element={<MonthlyAttendanceReportPage />} />
                <Route path="attendance/timesheet" element={<EmployeeTimesheetPage />} />
                <Route path="attendance/submit" element={<EmployeeTimesheetSubmitPage />} />
                <Route path="attendance/approvals" element={<TimesheetApprovalsPage />} />

                <Route path="leave/reviews" element={<LeaveRequestReviewsPage />} />
                <Route path="leave/allocations" element={<LeaveAllocationsPage />} />
                <Route path="leave/manage-balance" element={<ManageLeaveBalances />} />
              </Route>
            </Route>

            <Route path="/parent" element={<ParentRoute />}>
              <Route path="dashboard" element={<ParentDashboardPage />} />
              <Route path="holidays" element={<HolidayCalendarPage />} />
              <Route path="exceptional-work" element={<ExceptionalWorkPage />} />
            </Route>

            <Route path="/student" element={<StudentRoute />}>
              <Route path="dashboard" element={<StudentDashboardPage />} />
              <Route path="attendance" element={<StudentAttendancePage />} />
              <Route path="timetable" element={<StudentTimetablePage />} />
              <Route path="homework" element={<StudentHomeworkPage />} />
              <Route path="homework/:id" element={<StudentHomeworkDetailPage />} />
              <Route path="exams" element={<StudentExamsPage />} />
              <Route path="fee" element={<StudentFeePage />} />
              <Route path="leave" element={<StudentLeavePage />} />
              <Route path="announcements" element={<StudentAnnouncementsPage />} />
              <Route path="announcements/:id" element={<StudentAnnouncementDetailPage />} />
              <Route path="holidays" element={<HolidayCalendarPage />} />
              <Route path="exceptional-work" element={<ExceptionalWorkPage />} />
            </Route>

            {/* Any signed-in user */}
            <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
            <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
            <Route path={ROUTES.NOTIFICATION_SETTINGS} element={<NotificationSettingsPage />} />

            {/* School admin only (the backend allows only the admin on these APIs) */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.ADMIN} />}>
              <Route path={ROUTES.TEACHERS} element={<TeachersPage />} />
              <Route path={ROUTES.TEACHERS_NEW} element={<TeacherFormPage />} />
              <Route path={ROUTES.TEACHERS_VIEW} element={<TeacherFormPage />} />
              <Route path={ROUTES.TEACHERS_EDIT} element={<TeacherFormPage />} />

              <Route path={ROUTES.CLASSES} element={<ClassesPage />} />
              <Route path={ROUTES.CLASSES_NEW} element={<ClassFormPage />} />
              <Route path={ROUTES.CLASSES_EDIT} element={<ClassFormPage />} />

              <Route path={ROUTES.EXAM_SESSIONS_NEW} element={<ExamSessionFormPage />} />
              <Route path={ROUTES.EXAM_SESSIONS_EDIT} element={<ExamSessionFormPage />} />
              <Route path={ROUTES.EXAMS_NEW} element={<ExamFormPage />} />
              <Route path={ROUTES.EXAMS_BULK_CREATE} element={<BulkExamCreatePage />} />
              <Route path={ROUTES.EXAMS_EDIT} element={<ExamFormPage />} />

              <Route path={ROUTES.PREFERENCES} element={<PreferencesPage />} />
              <Route path={ROUTES.ORGANIZATION} element={<OrganizationSettingsPage />} />
              <Route path={ROUTES.HOLIDAYS} element={<HolidayCalendarPage />} />
              <Route path={ROUTES.EXCEPTIONAL_WORK} element={<ExceptionalWorkPage />} />
              <Route path={ROUTES.TIMETABLE_SETUP} element={<TimetableSetupPage />} />

              <Route
                path={ROUTES.ANNOUNCEMENTS}
                element={<Navigate to={ROUTES.ANNOUNCEMENTS_EMAIL} replace />}
              />
              <Route path={ROUTES.ANNOUNCEMENTS_EMAIL} element={<AnnouncementsEmailPage />} />
              <Route path={ROUTES.ANNOUNCEMENTS_SMS} element={<AnnouncementsSmsPage />} />
              <Route path="/announcements/:id" element={<AnnouncementDetailPage />} />

              <Route path={ROUTES.FEES.DASHBOARD} element={<FeeDashboardPage />} />
              <Route path={ROUTES.FEES.STRUCTURES} element={<FeeStructuresPage />} />
              <Route path={ROUTES.FEES.STRUCTURES_NEW} element={<CreateFeeStructurePage />} />
              <Route path={ROUTES.FEES.STRUCTURES_VIEW} element={<FeeStructureDetailPage />} />
              <Route path={ROUTES.FEES.STRUCTURES_EDIT} element={<EditFeeStructurePage />} />
              <Route path={ROUTES.FEES.STUDENT_FEES} element={<StudentFeesPage />} />
              <Route
                path={ROUTES.FEES.COMPONENT_REQUESTS}
                element={<StudentFeeComponentRequestsPage />}
              />
              <Route path={ROUTES.FEES.STUDENT_FEES_VIEW} element={<StudentFeeDetailPage />} />
              <Route path={ROUTES.FEES.STUDENT_FEES_EDIT} element={<StudentFeeEditPage />} />
              <Route path={ROUTES.FEES.PAYMENTS} element={<FeePaymentsPage />} />
              <Route path={ROUTES.FEES.PAYMENT_NEW} element={<RecordPaymentPage />} />
              <Route path={ROUTES.FEES.PAYMENT_NEW_FOR_STUDENT} element={<RecordPaymentPage />} />

              <Route path={ROUTES.STORE.CATALOG} element={<StoreCatalogPage />} />
              <Route path={ROUTES.STORE.CART} element={<StoreCartPage />} />
              <Route path={ROUTES.STORE.ORDER} element={<StoreOrderPage />} />
              <Route path={ROUTES.STORE.ORDERS} element={<StoreOrdersPage />} />
              <Route path={ROUTES.STORE.SETUP} element={<StoreSetupPage />} />
              <Route path={ROUTES.STORE.PRODUCT_SETUP} element={<StoreProductSetupPage />} />
              <Route path={ROUTES.STORE.ID_CARD_UPLOAD} element={<StoreIdCardUploadPage />} />
              <Route path={ROUTES.STORE.ID_CARD_REQUEST} element={<StoreIdCardRequestPage />} />

              <Route element={<LeaveLayout />}>
                <Route
                  path={`${ROUTES.LEAVE.ALLOCATIONS}/create`}
                  element={<LeaveAllocationsPage />}
                />
                <Route
                  path={`${ROUTES.LEAVE.ALLOCATIONS}/:id/edit`}
                  element={<LeaveAllocationsPage />}
                />
              </Route>
            </Route>

            {/* Admin and teachers (school staff are refused by these APIs) */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.ADMIN_TEACHER} />}>
              <Route path={ROUTES.STUDENTS} element={<StudentsListPage />} />
              <Route path={ROUTES.STUDENTS_NEW} element={<StudentFormPage />} />
              <Route path={ROUTES.STUDENTS_VIEW} element={<StudentFormPage />} />
              <Route path={ROUTES.STUDENTS_EDIT} element={<StudentFormPage />} />
              <Route path={ROUTES.ID_CARD_REVIEW} element={<IdCardReviewPage />} />
              <Route path={ROUTES.CLASS_PASSWORDS} element={<ClassPasswordsPage />} />

              {/* Teachers open a class from their own class list */}
              <Route path={ROUTES.CLASSES_VIEW} element={<ClassFormPage />} />

              <Route path={ROUTES.SUBJECTS} element={<SubjectsPage />} />
              <Route path={ROUTES.SUBJECTS_NEW} element={<SubjectFormPage />} />
              <Route path={ROUTES.SUBJECTS_VIEW} element={<SubjectFormPage />} />
              <Route path={ROUTES.SUBJECTS_EDIT} element={<SubjectFormPage />} />

              <Route path={ROUTES.MARKS_OVERVIEW} element={<MarksOverviewPage />} />
              <Route path={ROUTES.MARKS_ENTRY} element={<MarksEntryPage />} />

              <Route path={ROUTES.TIMETABLE} element={<ClassTimetablePage />} />
              <Route path={ROUTES.TIMETABLE_VIEW} element={<TimetableViewPage />} />
              <Route path={ROUTES.TIMETABLE_OVERRIDES} element={<TimetableOverridePage />} />

              <Route path={ROUTES.HOMEWORK} element={<HomeworkListPage />} />
              <Route path={ROUTES.HOMEWORK_NEW} element={<HomeworkCreatePage />} />
              <Route path={ROUTES.HOMEWORK_SUBMISSIONS} element={<HomeworkSubmissionsPage />} />
              <Route path={ROUTES.HOMEWORK_SUBMISSION_REVIEW} element={<SubmissionReviewPage />} />
              <Route path={ROUTES.HOMEWORK_VIEW} element={<HomeworkDetailPage />} />
              <Route path={ROUTES.HOMEWORK_EDIT} element={<HomeworkFormPage />} />

              {/* ID card approvals: school admin and the class teacher */}
              <Route path={ROUTES.STORE.PROOFS} element={<StoreProofsPage />} />
              <Route path={ROUTES.STORE.PROOF} element={<StoreProofReviewPage />} />

              <Route path="/attendance/mark" element={<MarkAttendancePage />} />
              <Route path="/attendance/summary" element={<AttendanceSummaryPage />} />
              <Route path="/attendance/report" element={<AttendanceReportPage />} />
              <Route path="/attendance/monthly" element={<MonthlyAttendanceReportPage />} />
              <Route path={ROUTES.ATTENDANCE.TIMESHEET} element={<EmployeeTimesheetPage />} />
              <Route
                path={ROUTES.ATTENDANCE.TIMESHEET_SUBMIT}
                element={<EmployeeTimesheetSubmitPage />}
              />
              <Route
                path={ROUTES.ATTENDANCE.TIMESHEET_APPROVALS}
                element={<TimesheetApprovalsPage />}
              />

              {/* Teachers view leave policies read-only; creating and editing is admin only */}
              <Route element={<LeaveLayout />}>
                <Route path={ROUTES.LEAVE.ALLOCATIONS} element={<LeaveAllocationsPage />} />
                <Route
                  path={`${ROUTES.LEAVE.ALLOCATIONS}/:id`}
                  element={<LeaveAllocationsPage />}
                />
              </Route>
              <Route path="/leave/dashboard/:userId" element={<LeaveDashboardPage />} />
              <Route path={ROUTES.LEAVE.REVIEWS} element={<LeaveRequestReviewsPage />} />
              <Route path={ROUTES.LEAVE.BALANCES} element={<ManageLeaveBalances />} />
            </Route>

            {/* Every school employee, school staff included */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.SCHOOL_EMPLOYEE} />}>
              <Route path={ROUTES.EXAMS} element={<ExamSessionsPage />} />
              <Route path={ROUTES.EXAMS_SCHEDULE} element={<ExamSchedulePage />} />
              <Route path={ROUTES.EXAMS_LIST} element={<ExamsListPage />} />
              <Route path={ROUTES.EXAMS_STATUS_CONTROL} element={<ExamStatusControlPage />} />
              <Route path={ROUTES.EXAM_SESSIONS_VIEW} element={<ExamSessionFormPage />} />
              <Route path={ROUTES.EXAMS_VIEW} element={<ExamFormPage />} />

              {/* Own leave: the request form returns here after saving */}
              <Route path={ROUTES.LEAVE.DASHBOARD} element={<LeaveDashboardPage />} />
              <Route path="/leave/requests/new" element={<LeaveRequestFormPage />} />
              <Route path="/leave/requests/:id" element={<LeaveRequestFormPage />} />
              <Route path="/leave/requests/:id/edit" element={<LeaveRequestFormPage />} />

              <Route
                path={ROUTES.CALENDAR}
                element={
                  <ComingSoonPage
                    title="Calendar"
                    description="Calendar feature is currently under development and will be available soon."
                  />
                }
              />
              <Route
                path={ROUTES.ANALYTICS}
                element={
                  <ComingSoonPage
                    title="Analytics"
                    description="Analytics feature is currently under development and will be available soon."
                  />
                }
              />
            </Route>

            {/* Feedback: every school user (the EduCard console has its own) */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.SCHOOL_USER} />}>
              <Route path={ROUTES.FEEDBACK} element={<FeedbackPage />} />
              <Route path={ROUTES.FEEDBACK_DETAIL} element={<FeedbackDetailPage />} />
            </Route>

            {/* Global search results: the roles the search APIs serve */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.SEARCH} />}>
              <Route path={ROUTES.SEARCH} element={<SearchResultsPage />} />
            </Route>

            {/* Shipment QR target: the school's admin and EduCard staff */}
            <Route element={<RolesRoute roles={ROUTE_ROLES.SHIPMENT} />}>
              <Route path={ROUTES.STORE.TRACK} element={<ShipmentTrackingPage />} />
            </Route>
          </Route>

          {/* 404 - Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
}

// Simple 404 component
function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="text-muted-foreground mt-2">Page not found</p>
        <a href="/" className="text-primary mt-4 inline-block hover:underline">
          Go to Home
        </a>
      </div>
    </div>
  );
}

export default App;
