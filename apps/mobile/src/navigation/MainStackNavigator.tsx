/**
 * MainStackNavigator
 * Native-stack that wraps the role-based bottom tabs and hosts shared screens
 * (reachable from any tab) on top. Add shared screens here as they are ported.
 */

import { USER_ROLES } from '@educard/shared';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppFooterNav } from '@/components/navigation/AppFooterNav';
import {
  FeeDashboardScreen,
  FeeStructuresScreen,
  FeeStructureDetailScreen,
  FeeStructureFormScreen,
  StudentFeesScreen,
  StudentFeeDetailScreen,
  StudentFeeEditScreen,
  PaymentsScreen,
  FeeAssignStudentScreen,
  StudentFeeComponentRequestsScreen,
} from '@/features/fee/screens';
import {
  NotificationSettingsScreen,
  NotificationsScreen,
  PushSession,
} from '@/features/notifications';
import { GlobalSearchScreen } from '@/features/search';
import AnnouncementDetailScreen from '@/screens/shared/AnnouncementDetailScreen';
import { ParentAcademicsTaskScreen } from '@/screens/parent/ParentAcademicsScreen';
import AnnouncementsScreen from '@/screens/shared/AnnouncementsScreen';
import AnnouncementCreateScreen from '@/screens/shared/AnnouncementCreateScreen';
import AttendanceReportScreen from '@/screens/shared/attendance/AttendanceReportScreen';
import MarkAttendanceScreen from '@/screens/shared/attendance/MarkAttendanceScreen';
import ChangeEmailScreen from '@/screens/shared/ChangeEmailScreen';
import ChangePasswordScreen from '@/screens/shared/ChangePasswordScreen';
import ChangePhoneScreen from '@/screens/shared/ChangePhoneScreen';
import SecurityQuestionsScreen from '@/screens/shared/SecurityQuestionsScreen';
import ClassDetailScreen from '@/screens/shared/ClassDetailScreen';
import ClassesScreen from '@/screens/shared/ClassesScreen';
import CreateClassScreen from '@/screens/shared/CreateClassScreen';
import CreateLeaveAllocationScreen from '@/screens/shared/CreateLeaveAllocationScreen';
import ClassPasswordsScreen from '@/screens/shared/ClassPasswordsScreen';
import CreateStudentScreen from '@/screens/shared/CreateStudentScreen';
import CreateSubjectScreen from '@/screens/shared/CreateSubjectScreen';
import CreateTeacherScreen from '@/screens/shared/CreateTeacherScreen';
import EditClassScreen from '@/screens/shared/EditClassScreen';
import EditLeaveAllocationScreen from '@/screens/shared/EditLeaveAllocationScreen';
import EditStudentScreen from '@/screens/shared/EditStudentScreen';
import EditSubjectScreen from '@/screens/shared/EditSubjectScreen';
import EditTeacherScreen from '@/screens/shared/EditTeacherScreen';
import FeedbackScreen from '@/screens/shared/feedback/FeedbackScreen';
import FeedbackDetailScreen from '@/screens/shared/feedback/FeedbackDetailScreen';
import StoreCatalogScreen from '@/screens/shared/store/StoreCatalogScreen';
import StoreCartScreen from '@/screens/shared/store/StoreCartScreen';
import StoreOrdersScreen from '@/screens/shared/store/StoreOrdersScreen';
import StoreOrderDetailScreen from '@/screens/shared/store/StoreOrderDetailScreen';
import StoreSetupScreen from '@/screens/shared/store/StoreSetupScreen';
import StoreOrderScreen from '@/screens/shared/store/StoreOrderScreen';
import StoreProductSetupScreen from '@/screens/shared/store/StoreProductSetupScreen';
import StoreIdCardDesignsScreen from '@/screens/shared/store/StoreIdCardDesignsScreen';
import ShipmentTrackingScreen from '@/screens/shared/store/ShipmentTrackingScreen';
import IdCardReviewScreen from '@/screens/shared/store/IdCardReviewScreen';
import StoreProofReviewScreen from '@/screens/shared/store/StoreProofReviewScreen';
import StoreProofsScreen from '@/screens/shared/store/StoreProofsScreen';
import HelpSupportScreen from '@/screens/shared/HelpSupportScreen';
import HolidaysScreen from '@/screens/shared/holidays/HolidaysScreen';
import HomeworkDetailScreen from '@/screens/shared/homework/HomeworkDetailScreen';
import HomeworkListScreen from '@/screens/shared/homework/HomeworkListScreen';
import CreateHomeworkScreen from '@/screens/shared/homework/CreateHomeworkScreen';
import CreateExamSessionScreen from '@/screens/shared/exams/CreateExamSessionScreen';
import CreateExamScreen from '@/screens/shared/exams/CreateExamScreen';
import EditExamSessionScreen from '@/screens/shared/exams/EditExamSessionScreen';
import EnterMarksScreen from '@/screens/shared/exams/EnterMarksScreen';
import ExamDashboardScreen from '@/screens/shared/exams/ExamDashboardScreen';
import ExamsListScreen from '@/screens/shared/exams/ExamsListScreen';
import ExamSessionsScreen from '@/screens/shared/exams/ExamSessionsScreen';
import MarksScreen from '@/screens/shared/exams/MarksScreen';
import ExamStudentDetailScreen from '@/screens/shared/exams/StudentDetailScreen';
import EditHomeworkScreen from '@/screens/shared/homework/EditHomeworkScreen';
import ReviewScreen from '@/screens/shared/homework/ReviewScreen';
import SubmissionsScreen from '@/screens/shared/homework/SubmissionsScreen';
import OrgPreferencesScreen from '@/screens/shared/preferences/PreferencesScreen';
import ProfileScreen from '@/screens/shared/profile/ProfileScreen';
import StudentProfileScreen from '@/screens/shared/profile/StudentProfileScreen';
import SwitchProfileScreen from '@/screens/shared/profile-switch/SwitchProfileScreen';
import SyncProfilesScreen from '@/screens/shared/profile-switch/SyncProfilesScreen';
import StudentLeaveScreen from '@/screens/shared/student/StudentLeaveScreen';
import ManageLeaveBalancesScreen from '@/screens/shared/leave/manage-balances/ManageLeaveBalancesScreen';
import AssignEntryScreen from '@/screens/shared/timetable/AssignEntryScreen';
import OverrideDayScreen from '@/screens/shared/timetable/OverrideDayScreen';
import SlotsEditorScreen from '@/screens/shared/timetable/SlotsEditorScreen';
import TeacherTimetableScreen from '@/screens/shared/timetable/TeacherTimetableScreen';
import TimetableScreen from '@/screens/shared/timetable/TimetableScreen';
import TimetableSetupScreen from '@/screens/shared/timetable/TimetableSetupScreen';
import ApplyLeaveScreen from '@/screens/shared/leave/ApplyLeaveScreen';
import LeaveAllocationsScreen from '@/screens/shared/leave/LeaveAllocationsScreen';
import LeaveApprovalsScreen from '@/screens/shared/leave/LeaveApprovalsScreen';
import MyLeaveRequestsScreen from '@/screens/shared/leave/MyLeaveRequestsScreen';
import MyTimesheetScreen from '@/screens/shared/timesheets/MyTimesheetScreen';
import TimesheetApprovalsScreen from '@/screens/shared/timesheets/TimesheetApprovalsScreen';
import StudentDetailScreen from '@/screens/shared/StudentDetailScreen';
import StudentsScreen from '@/screens/shared/StudentsScreen';
import SubjectDetailScreen from '@/screens/shared/SubjectDetailScreen';
import SubjectsScreen from '@/screens/shared/SubjectsScreen';
import TeacherDetailScreen from '@/screens/shared/TeacherDetailScreen';
import TeachersScreen from '@/screens/shared/TeachersScreen';
import StudentExamDetailScreen from '@/screens/shared/student/StudentExamDetailScreen';
import StudentHomeworkDetailScreen from '@/screens/shared/student/StudentHomeworkDetailScreen';
import ExceptionalWorkScreen from '@/screens/shared/exceptional-work/ExceptionalWorkScreen';
import OrganizationSettingsScreen from '@/screens/shared/organization/OrganizationSettingsScreen';
import ComplaintDetailScreen from '@/screens/platform/ComplaintDetailScreen';
import PlatformOrderScreen from '@/screens/platform/PlatformOrderScreen';
import PlatformOrderLineScreen from '@/screens/platform/PlatformOrderLineScreen';
import ComplaintsScreen from '@/screens/platform/ComplaintsScreen';
import MasterRecordEditorScreen from '@/screens/platform/MasterRecordEditorScreen';
import MasterRecordsScreen from '@/screens/platform/MasterRecordsScreen';
import MasterTablesScreen from '@/screens/platform/MasterTablesScreen';
import PlatformOrdersScreen from '@/screens/platform/PlatformOrdersScreen';
import SchoolAgentScreen from '@/screens/platform/SchoolAgentScreen';
import SchoolDataScreen from '@/screens/platform/SchoolDataScreen';
import SchoolPersonScreen from '@/screens/platform/SchoolPersonScreen';
import SchoolDetailScreen from '@/screens/platform/SchoolDetailScreen';
import SchoolsScreen from '@/screens/platform/SchoolsScreen';
import StaffEditorScreen from '@/screens/platform/StaffEditorScreen';
import StaffMemberScreen from '@/screens/platform/StaffMemberScreen';
import MyPhotoScreen from '@/screens/platform/MyPhotoScreen';
import PlatformCatalogScreen from '@/screens/platform/PlatformCatalogScreen';
import PlatformDesignRequestsScreen from '@/screens/platform/PlatformDesignRequestsScreen';
import ReviewsScreen from '@/screens/platform/ReviewsScreen';
import TeamScreen from '@/screens/platform/TeamScreen';

import { MainTabsNavigator } from './MainTabsNavigator';
import { canOpenScreen, type StackScreenName } from './screen-roles';
import type { SharedStackParamList } from './types';

const Stack = createNativeStackNavigator<SharedStackParamList>();

type MainStackNavigatorProps = {
  role: string | null;
};

// Student and parent share one (student) account; both get the read-only profile.
function isStudentPortalRole(role: string | null) {
  return role?.toLowerCase() === USER_ROLES.STUDENT;
}

/**
 * The stack with only the screens `role` may open (SCREEN_ROLES), so a link or notification
 * to any other screen is a no-op instead of opening a screen whose APIs refuse the role.
 */
function RoleStack({
  role,
  children,
  ...props
}: Readonly<
  { role: string | null } & React.ComponentProps<typeof Stack.Navigator>
>) {
  const screens = React.Children.toArray(children).filter(
    child =>
      React.isValidElement<{ name: StackScreenName }>(child) &&
      canOpenScreen(role, child.props.name),
  );
  return <Stack.Navigator {...props}>{screens}</Stack.Navigator>;
}

function renderScreenBoundary({
  route,
  children,
}: Readonly<{
  route: { name: string };
  children: React.ReactElement;
}>) {
  return <ErrorBoundary label={route.name}>{children}</ErrorBoundary>;
}

export function MainStackNavigator({
  role,
}: Readonly<MainStackNavigatorProps>) {
  return (
    <View style={styles.container}>
      <RoleStack
        role={role}
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        screenLayout={renderScreenBoundary}
      >
        <Stack.Screen name="Tabs">
          {() => (
            <>
              <PushSession />
              <MainTabsNavigator role={role} />
            </>
          )}
        </Stack.Screen>
        <Stack.Screen name="GlobalSearch" component={GlobalSearchScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen
          name="NotificationSettings"
          component={NotificationSettingsScreen}
        />
        <Stack.Screen name="Announcements" component={AnnouncementsScreen} />
        <Stack.Screen
          name="AnnouncementCreate"
          component={AnnouncementCreateScreen}
        />
        <Stack.Screen
          name="AnnouncementDetail"
          component={AnnouncementDetailScreen}
        />
        <Stack.Screen name="Subjects" component={SubjectsScreen} />
        <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
        <Stack.Screen name="SubjectCreate" component={CreateSubjectScreen} />
        <Stack.Screen name="SubjectEdit" component={EditSubjectScreen} />
        <Stack.Screen name="Classes" component={ClassesScreen} />
        <Stack.Screen name="ClassDetail" component={ClassDetailScreen} />
        <Stack.Screen name="ClassCreate" component={CreateClassScreen} />
        <Stack.Screen name="ClassEdit" component={EditClassScreen} />
        <Stack.Screen name="Students" component={StudentsScreen} />
        <Stack.Screen name="StudentDetail" component={StudentDetailScreen} />
        <Stack.Screen name="StudentCreate" component={CreateStudentScreen} />
        <Stack.Screen name="StudentEdit" component={EditStudentScreen} />
        <Stack.Screen name="ClassPasswords" component={ClassPasswordsScreen} />
        <Stack.Screen name="Teachers" component={TeachersScreen} />
        <Stack.Screen name="TeacherDetail" component={TeacherDetailScreen} />
        <Stack.Screen name="TeacherCreate" component={CreateTeacherScreen} />
        <Stack.Screen name="TeacherEdit" component={EditTeacherScreen} />
        <Stack.Screen
          name="LeaveMyRequests"
          component={MyLeaveRequestsScreen}
        />
        <Stack.Screen name="LeaveApply" component={ApplyLeaveScreen} />
        <Stack.Screen name="LeaveApprovals" component={LeaveApprovalsScreen} />
        <Stack.Screen
          name="LeaveAllocations"
          component={LeaveAllocationsScreen}
        />
        <Stack.Screen
          name="LeaveAllocationCreate"
          component={CreateLeaveAllocationScreen}
        />
        <Stack.Screen
          name="LeaveAllocationEdit"
          component={EditLeaveAllocationScreen}
        />
        <Stack.Screen
          name="LeaveManageBalances"
          component={ManageLeaveBalancesScreen}
        />
        <Stack.Screen
          name="TimesheetMySubmissions"
          component={MyTimesheetScreen}
        />
        <Stack.Screen
          name="TimesheetApprovals"
          component={TimesheetApprovalsScreen}
        />
        <Stack.Screen name="Holidays" component={HolidaysScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen
          name="SecurityQuestions"
          component={SecurityQuestionsScreen}
        />
        <Stack.Screen name="ChangeEmail" component={ChangeEmailScreen} />
        <Stack.Screen name="ChangePhone" component={ChangePhoneScreen} />
        <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
        <Stack.Screen name="Feedback" component={FeedbackScreen} />
        <Stack.Screen name="FeedbackDetail" component={FeedbackDetailScreen} />
        <Stack.Screen name="StoreCatalog" component={StoreCatalogScreen} />
        <Stack.Screen name="StoreCart" component={StoreCartScreen} />
        <Stack.Screen name="StoreOrders" component={StoreOrdersScreen} />
        <Stack.Screen
          name="StoreOrderDetail"
          component={StoreOrderDetailScreen}
        />
        <Stack.Screen name="StoreSetup" component={StoreSetupScreen} />
        <Stack.Screen name="StoreOrder" component={StoreOrderScreen} />
        <Stack.Screen
          name="StoreProductSetup"
          component={StoreProductSetupScreen}
        />
        <Stack.Screen
          name="StoreIdCardDesigns"
          component={StoreIdCardDesignsScreen}
        />
        <Stack.Screen
          name="ShipmentTracking"
          component={ShipmentTrackingScreen}
        />
        <Stack.Screen name="StoreProofs" component={StoreProofsScreen} />
        <Stack.Screen
          name="StoreProofReview"
          component={StoreProofReviewScreen}
        />
        <Stack.Screen name="IdCardReview" component={IdCardReviewScreen} />
        <Stack.Screen name="Profile">
          {() =>
            isStudentPortalRole(role) ? (
              <StudentProfileScreen />
            ) : (
              <ProfileScreen />
            )
          }
        </Stack.Screen>
        <Stack.Screen name="SwitchProfile" component={SwitchProfileScreen} />
        <Stack.Screen name="SyncProfiles" component={SyncProfilesScreen} />
        <Stack.Screen name="StudentLeave" component={StudentLeaveScreen} />
        <Stack.Screen
          name="StudentAcademicsTask"
          component={ParentAcademicsTaskScreen}
        />
        <Stack.Screen name="Preferences" component={OrgPreferencesScreen} />
        <Stack.Screen name="Timetable" component={TimetableScreen} />
        <Stack.Screen
          name="TimetableTeacher"
          component={TeacherTimetableScreen}
        />
        <Stack.Screen
          name="TimetableAssignEntry"
          component={AssignEntryScreen}
        />
        <Stack.Screen name="TimetableSetup" component={TimetableSetupScreen} />
        <Stack.Screen
          name="TimetableOverrideDay"
          component={OverrideDayScreen}
        />
        <Stack.Screen
          name="TimetableSlotsEditor"
          component={SlotsEditorScreen}
        />
        <Stack.Screen name="HomeworkList" component={HomeworkListScreen} />
        <Stack.Screen name="HomeworkDetail" component={HomeworkDetailScreen} />
        <Stack.Screen name="HomeworkCreate" component={CreateHomeworkScreen} />
        <Stack.Screen name="HomeworkEdit" component={EditHomeworkScreen} />
        <Stack.Screen
          name="HomeworkSubmissions"
          component={SubmissionsScreen}
        />
        <Stack.Screen name="HomeworkReview" component={ReviewScreen} />
        <Stack.Screen name="ExamSessions" component={ExamSessionsScreen} />
        <Stack.Screen
          name="ExamCreateSession"
          component={CreateExamSessionScreen}
        />
        <Stack.Screen
          name="ExamEditSession"
          component={EditExamSessionScreen}
        />
        <Stack.Screen name="ExamDashboard" component={ExamDashboardScreen} />
        <Stack.Screen name="ExamsList" component={ExamsListScreen} />
        <Stack.Screen name="ExamCreate" component={CreateExamScreen} />
        <Stack.Screen name="ExamEnterMarks" component={EnterMarksScreen} />
        <Stack.Screen name="ExamMarks" component={MarksScreen} />
        <Stack.Screen
          name="ExamStudentDetail"
          component={ExamStudentDetailScreen}
        />
        <Stack.Screen
          name="AttendanceReport"
          component={AttendanceReportScreen}
        />
        <Stack.Screen name="AttendanceMark" component={MarkAttendanceScreen} />
        <Stack.Screen name="FeeDashboard" component={FeeDashboardScreen} />
        <Stack.Screen name="FeeStructures" component={FeeStructuresScreen} />
        <Stack.Screen
          name="FeeStructureDetail"
          component={FeeStructureDetailScreen}
        />
        <Stack.Screen
          name="FeeStructureForm"
          component={FeeStructureFormScreen}
        />
        <Stack.Screen
          name="FeeAssignStudent"
          component={FeeAssignStudentScreen}
        />
        <Stack.Screen name="FeePayments" component={PaymentsScreen} />
        <Stack.Screen name="FeeStudentFees" component={StudentFeesScreen} />
        <Stack.Screen
          name="FeeStudentDetail"
          component={StudentFeeDetailScreen}
        />
        <Stack.Screen name="FeeStudentEdit" component={StudentFeeEditScreen} />
        <Stack.Screen
          name="FeeComponentRequests"
          component={StudentFeeComponentRequestsScreen}
        />
        <Stack.Screen
          name="StudentExamDetail"
          component={StudentExamDetailScreen}
        />
        <Stack.Screen
          name="StudentHomeworkDetail"
          component={StudentHomeworkDetailScreen}
        />
        <Stack.Screen
          name="ExceptionalWork"
          component={ExceptionalWorkScreen}
        />
        <Stack.Screen
          name="Organization"
          component={OrganizationSettingsScreen}
        />
        <Stack.Screen name="PlatformSchool" component={SchoolDetailScreen} />
        <Stack.Screen name="PlatformSchoolData" component={SchoolDataScreen} />
        <Stack.Screen
          name="PlatformSchoolPerson"
          component={SchoolPersonScreen}
        />
        <Stack.Screen
          name="PlatformSchoolOrders"
          component={PlatformOrdersScreen}
        />
        <Stack.Screen
          name="PlatformSchoolComplaints"
          component={ComplaintsScreen}
        />
        <Stack.Screen
          name="PlatformSchoolAgent"
          component={SchoolAgentScreen}
        />
        <Stack.Screen
          name="PlatformComplaint"
          component={ComplaintDetailScreen}
        />
        <Stack.Screen name="PlatformOrder" component={PlatformOrderScreen} />
        <Stack.Screen
          name="PlatformOrderLine"
          component={PlatformOrderLineScreen}
        />
        <Stack.Screen name="PlatformTeam" component={TeamScreen} />
        <Stack.Screen
          name="PlatformStaffEditor"
          component={StaffEditorScreen}
        />
        <Stack.Screen
          name="PlatformStaffMember"
          component={StaffMemberScreen}
        />
        <Stack.Screen name="PlatformAgentSchools" component={SchoolsScreen} />
        <Stack.Screen
          name="PlatformStoreCatalog"
          component={PlatformCatalogScreen}
        />
        <Stack.Screen
          name="PlatformDesignRequests"
          component={PlatformDesignRequestsScreen}
        />
        <Stack.Screen name="PlatformReviews" component={ReviewsScreen} />
        <Stack.Screen name="PlatformMasters" component={MasterTablesScreen} />
        <Stack.Screen
          name="PlatformMasterRecords"
          component={MasterRecordsScreen}
        />
        <Stack.Screen
          name="PlatformMasterRecord"
          component={MasterRecordEditorScreen}
        />
        <Stack.Screen name="PlatformMyPhoto" component={MyPhotoScreen} />
      </RoleStack>
      <AppFooterNav role={role} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
