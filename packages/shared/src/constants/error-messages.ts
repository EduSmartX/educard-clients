/**
 * Centralized error messages for the application
 * Shared across Web, iOS, and Android
 */

export const ErrorMessages = {
  // Generic errors
  GENERIC_ERROR: "Something went wrong. Please try again.",
  GENERIC_RETRY: "An error occurred. Please try again.",
  NETWORK_ERROR: "Network error. Please check your connection.",
  NO_SERVER_RESPONSE:
    "No response from server. Please check your internet connection.",
  UNAUTHORIZED: "You are not authorized to perform this action.",
  AUTH_REQUIRED: "Authentication required. Please login again.",
  FORBIDDEN: "Access forbidden.",
  FORBIDDEN_ACTION: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
  INVALID_REQUEST: "Invalid request. Please check your input.",
  VALIDATION_ERROR: "Validation error. Please check your input.",
  TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
  SERVER_ERROR: "Server error. Please try again later.",
  SERVICE_UNAVAILABLE: "Service unavailable. Please try again later.",
  CONFLICT: "A conflict occurred.",
  UNSAFE_LINK:
    "This link can't be opened here. Only web, phone and email links are allowed.",
  LINK_OPEN_FAILED: "Could not open the link.",

  // Authentication errors
  LOGIN_FAILED: "Login failed. Please check your credentials.",
  SESSION_EXPIRED: "Your session has expired. Please login again.",
  INVALID_TOKEN: "Invalid or expired token.",

  // Validation errors
  REQUIRED_FIELD: "This field is required.",
  INVALID_EMAIL: "Please enter a valid email address.",
  INVALID_PHONE: "Please enter a valid phone number.",
  INVALID_DATE: "Please enter a valid date.",
  PASSWORD_MISMATCH: "Passwords do not match.",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters.",

  // CRUD operation errors
  CREATE_FAILED: "Failed to create. Please try again.",
  UPDATE_FAILED: "Failed to update. Please try again.",
  DELETE_FAILED: "Failed to delete. Please try again.",
  FETCH_FAILED: "Failed to load data. Please try again.",

  // Feature-specific errors
  STUDENT: {
    CREATE_FAILED: "Failed to create student. Please try again.",
    UPDATE_FAILED: "Failed to update student. Please try again.",
    DELETE_FAILED: "Failed to delete student. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate student. Please try again.",
    FETCH_FAILED: "Failed to load students. Please try again.",
    BULK_UPLOAD_FAILED: "Failed to upload students. Please try again.",
    DOWNLOAD_TEMPLATE_FAILED: "Failed to download student template.",
    NOT_FOUND: "Student not found.",
    SET_TEMP_PASSWORD_FAILED:
      "Failed to set the temporary password. Please try again.",
    SHOW_TEMP_PASSWORD_FAILED:
      "Failed to load the temporary password. Please try again.",
    PASSWORD_STATUS_FAILED:
      "Failed to load the class passwords. Please try again.",
    RESET_PASSWORDS_FAILED: "Failed to reset passwords. Please try again.",
    DOWNLOAD_PASSWORDS_FAILED:
      "Failed to download the passwords. Please try again.",
  },

  TEACHER: {
    CREATE_FAILED: "Failed to create teacher. Please try again.",
    UPDATE_FAILED: "Failed to update teacher. Please try again.",
    DELETE_FAILED: "Failed to delete teacher. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate teacher. Please try again.",
    FETCH_FAILED: "Failed to load teachers. Please try again.",
    BULK_UPLOAD_FAILED: "Failed to upload teachers. Please try again.",
    DOWNLOAD_TEMPLATE_FAILED: "Failed to download teacher template.",
    NOT_FOUND: "Teacher not found.",
    RESEND_VERIFICATION_FAILED:
      "Failed to resend the verification link. Please try again.",
  },

  CLASS: {
    CREATE_FAILED: "Failed to create class. Please try again.",
    UPDATE_FAILED: "Failed to update class. Please try again.",
    DELETE_FAILED: "Failed to delete class. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate class. Please try again.",
    BULK_UPLOAD_FAILED: "Failed to upload classes. Please try again.",
    FETCH_FAILED: "Failed to load classes. Please try again.",
    NOT_FOUND: "Class not found.",
  },

  SUBJECT: {
    CREATE_FAILED: "Failed to create subject. Please try again.",
    UPDATE_FAILED: "Failed to update subject. Please try again.",
    DELETE_FAILED: "Failed to delete subject. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate subject. Please try again.",
    FETCH_FAILED: "Failed to load subjects. Please try again.",
    BULK_UPLOAD_FAILED: "Failed to upload subjects. Please try again.",
    DOWNLOAD_TEMPLATE_FAILED: "Failed to download subject template.",
    NOT_FOUND: "Subject not found.",
  },

  ATTENDANCE: {
    MARK_FAILED: "Failed to mark attendance. Please try again.",
    BULK_MARK_FAILED: "Failed to bulk mark attendance. Please try again.",
    FETCH_FAILED: "Failed to load attendance records. Please try again.",
    APPROVE_FAILED: "Failed to approve attendance. Please try again.",
    VALIDATE_DATE_FAILED: "Failed to validate date. Please try again.",
    INVALID_DATE: "Invalid attendance date.",
    NO_PERMISSION:
      "You do not have permission to mark attendance for this class.",
    TIMESHEET_SUBMIT_FAILED: "Failed to submit timesheet. Please try again.",
    TIMESHEET_FETCH_FAILED:
      "Failed to load timesheet submissions. Please try again.",
    TIMESHEET_REVIEW_FAILED: "Failed to review timesheet. Please try again.",
    TIMESHEET_APPROVE_FAILED: "Failed to approve timesheet. Please try again.",
    TIMESHEET_REJECT_FAILED: "Failed to reject timesheet. Please try again.",
    EMPLOYEE_ATTENDANCE_FETCH_FAILED:
      "Failed to load employee attendance. Please try again.",
    REJECTION_COMMENT_REQUIRED:
      "Comments are required when rejecting a timesheet.",
  },

  EXAM_SESSION: {
    CREATE_FAILED: "Failed to create exam session. Please try again.",
    UPDATE_FAILED: "Failed to update exam session. Please try again.",
    DELETE_FAILED: "Failed to delete exam session. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate exam session. Please try again.",
    FETCH_FAILED: "Failed to load exam sessions. Please try again.",
    NOT_FOUND: "Exam session not found.",
  },

  EXAM: {
    CREATE_FAILED: "Failed to create exam. Please try again.",
    UPDATE_FAILED: "Failed to update exam. Please try again.",
    DELETE_FAILED: "Failed to delete exam. Please try again.",
    REACTIVATE_FAILED: "Failed to reactivate exam. Please try again.",
    FETCH_FAILED: "Failed to load exams. Please try again.",
    NOT_FOUND: "Exam not found.",
  },

  MARK: {
    CREATE_FAILED: "Failed to record mark. Please try again.",
    UPDATE_FAILED: "Failed to update mark. Please try again.",
    DELETE_FAILED: "Failed to delete mark. Please try again.",
    FETCH_FAILED: "Failed to load marks. Please try again.",
    BULK_CREATE_FAILED: "Failed to bulk record marks. Please try again.",
  },

  HOLIDAY: {
    CREATE_FAILED: "Failed to create holiday. Please try again.",
    UPDATE_FAILED: "Failed to update holiday. Please try again.",
    DELETE_FAILED: "Failed to delete holiday. Please try again.",
    FETCH_FAILED: "Failed to load holidays. Please try again.",
    BULK_UPLOAD_FAILED: "Failed to upload holidays. Please try again.",
    DOWNLOAD_TEMPLATE_FAILED: "Failed to download holiday template.",
  },

  EXCEPTIONAL_WORK: {
    CREATE_FAILED: "Failed to create exception. Please try again.",
    UPDATE_FAILED: "Failed to update exception. Please try again.",
    DELETE_FAILED: "Failed to delete exception. Please try again.",
    FETCH_FAILED: "Failed to load exceptions. Please try again.",
  },

  ORGANIZATION: {
    CREATE_FAILED: "Failed to create organization. Please try again.",
    UPDATE_FAILED: "Failed to update organization. Please try again.",
    FETCH_FAILED: "Failed to load organization details. Please try again.",
    NOT_FOUND: "Organization not found.",
  },

  LEAVE: {
    CREATE_REQUEST_FAILED: "Failed to submit leave request. Please try again.",
    UPDATE_REQUEST_FAILED: "Failed to update leave request. Please try again.",
    CANCEL_REQUEST_FAILED: "Failed to cancel leave request. Please try again.",
    APPROVE_REQUEST_FAILED:
      "Failed to approve leave request. Please try again.",
    REJECT_REQUEST_FAILED: "Failed to reject leave request. Please try again.",
    DELETE_ALLOCATION_FAILED:
      "Failed to delete leave allocation. Please try again.",
    ADD_BALANCE_FAILED: "Failed to add leave balance. Please try again.",
    UPDATE_BALANCE_FAILED: "Failed to update leave balance. Please try again.",
    DELETE_BALANCE_FAILED: "Failed to delete leave balance. Please try again.",
    USER_NOT_SELECTED: "User not selected.",
    NO_AVAILABLE_TYPES: "No available leave types.",
  },

  TIMETABLE: {
    CREATE_GROUP_FAILED: "Failed to create class group. Please try again.",
    UPDATE_GROUP_FAILED: "Failed to update class group. Please try again.",
    DELETE_GROUP_FAILED: "Failed to delete class group. Please try again.",
    ADD_CLASS_FAILED: "Failed to add class to group. Please try again.",
    REMOVE_CLASS_FAILED: "Failed to remove class from group. Please try again.",
    SAVE_SLOTS_FAILED: "Failed to save time slots. Please try again.",
    CLEAR_DAY_FAILED: "Failed to clear day slots. Please try again.",
    CREATE_ENTRY_FAILED: "Failed to save timetable entry. Please try again.",
    DELETE_ENTRY_FAILED: "Failed to delete timetable entry. Please try again.",
    FETCH_FAILED: "Failed to load timetable data. Please try again.",
  },

  FEE: {
    // Fee Structure
    STRUCTURE_CREATE_FAILED:
      "Failed to create fee structure. Please try again.",
    STRUCTURE_UPDATE_FAILED:
      "Failed to update fee structure. Please try again.",
    STRUCTURE_DELETE_FAILED:
      "Failed to delete fee structure. Please try again.",
    STRUCTURE_FETCH_FAILED: "Failed to load fee structures. Please try again.",
    STRUCTURE_NOT_FOUND: "Fee structure not found.",
    // Student Fee
    STUDENT_FEE_CREATE_FAILED:
      "Failed to assign fee to student. Please try again.",
    STUDENT_FEE_UPDATE_FAILED:
      "Failed to update student fee. Please try again.",
    STUDENT_FEE_DELETE_FAILED:
      "Failed to delete student fee. Please try again.",
    STUDENT_FEE_FETCH_FAILED: "Failed to load student fees. Please try again.",
    STUDENT_FEE_NOT_FOUND: "Student fee record not found.",
    DUPLICATE_STUDENT_FEE:
      "A fee record already exists for this student and fee structure.",
    // Payment
    PAYMENT_CREATE_FAILED: "Failed to record payment. Please try again.",
    PAYMENT_FETCH_FAILED: "Failed to load payments. Please try again.",
    PAYMENT_NOT_FOUND: "Payment record not found.",
    INVALID_PAYMENT_AMOUNT: "Payment amount cannot exceed balance due.",
    ALREADY_FULLY_PAID: "This fee is already fully paid.",
    // Reminder
    REMINDER_SEND_FAILED: "Failed to send reminder. Please try again.",
    BULK_REMINDER_FAILED: "Failed to send bulk reminders. Please try again.",
    // Dashboard
    DASHBOARD_FETCH_FAILED: "Failed to load fee dashboard. Please try again.",
    DEFAULTERS_FETCH_FAILED:
      "Failed to load defaulters list. Please try again.",
    // Validation
    INVALID_COMPONENTS:
      "Invalid fee components. Each component must have a valid name and amount.",
    INVALID_DISCOUNT: "Discount percentage must be between 0 and 100.",
    CHEQUE_DETAILS_REQUIRED:
      "Cheque number and bank name are required for cheque payments.",
  },

  AUTH: {
    PENDING_APPROVAL: "Organization pending approval.",
    ORGANIZATION_REJECTED: "Organization has been rejected.",
    SEND_OTP_FAILED: "Failed to send OTP. Please try again.",
    SEND_VERIFICATION_CODES_FAILED:
      "Failed to send verification codes. Please try again.",
    OTP_ALREADY_SENT_RECENTLY:
      "Verification codes were already sent recently. Check your inbox, or wait to resend.",
    INVALID_OTP: "Please enter a valid 6-digit OTP.",
    VERIFY_OTP_FAILED: "Failed to verify OTP. Please try again.",
    ADMIN_PHONE_REQUIRED: "Enter administrator mobile number first.",
    PASSWORD_RESET_FAILED:
      "Invalid OTP or failed to reset password. Please try again.",
    REGISTRATION_FAILED: "Failed to register. Please try again.",
  },

  PROFILE: {
    UPDATE_FAILED: "Failed to update profile. Please try again.",
    CHANGE_PASSWORD_FAILED: "Failed to change password. Please try again.",
    SEND_OTP_FAILED: "Failed to send OTP. Please try again.",
    UPDATE_EMAIL_FAILED: "Failed to update email. Please try again.",
    UPDATE_PHONE_FAILED: "Failed to update phone. Please try again.",
    PHOTO_UPLOAD_FAILED: "Failed to upload profile photo. Please try again.",
    PHOTO_DELETE_FAILED: "Failed to delete profile photo. Please try again.",
    PHOTO_FETCH_FAILED: "Failed to load profile photo.",
    REQUEST_SYNC_OTP_FAILED:
      "Failed to send verification code. Please try again.",
    SYNC_PROFILES_FAILED:
      "Failed to sync profiles. Please check the code and try again.",
  },

  LOCATION_UNAVAILABLE: "Unable to get location.",
  FILE_NOT_SELECTED: "Please select a file to upload.",

  // File upload errors
  FILE_TOO_LARGE: "File size exceeds the maximum limit.",
  INVALID_FILE_TYPE:
    "Invalid file type. Please upload the correct file format.",
  UPLOAD_FAILED: "File upload failed. Please try again.",

  // Form validation errors
  FORM: {
    INVALID_INPUT: "Please check your input and try again.",
    MISSING_REQUIRED: "Please fill in all required fields.",
  },
} as const;

export const ToastTitles = {
  ERROR: "Error",
  VALIDATION_ERROR: "Validation Error",
  SUCCESS: "Success",
  INFO: "Info",
  WARNING: "Warning",
} as const;

export const CommonUiText = {
  CANCEL: "Cancel",
  RESET: "Reset",
  SAVE: "Save",
  SAVE_CHANGES: "Save Changes",
  SAVING: "Saving...",
  RETRY: "Retry",
  NO_CHANGES: "No Changes",
  CHANGES_DISCARDED: "Changes Discarded",
  DISCARD_CHANGES: "Discard Changes",
  SEND_OTP: "Send OTP",
  UPDATE_EMAIL: "Update Email",
  UPDATE_PHONE: "Update Phone",
  CHANGE_PASSWORD: "Change Password",
  SIGN_IN: "Sign In",
  SIGN_UP: "Sign Up",
  SIGN_OUT: "Sign Out",
  FORGOT_PASSWORD: "Forgot password?",
  LOADING: "Loading...",
  SUBMITTING: "Submitting...",
  GETTING_LOCATION: "Getting location...",
  CONFIRM: "Confirm",
  DELETE: "Delete",
  EDIT: "Edit",
  VIEW: "View",
  CLOSE: "Close",
  BACK: "Back",
  NEXT: "Next",
  DONE: "Done",
  SEARCH: "Search",
  FILTER: "Filter",
  CLEAR: "Clear",
  APPLY: "Apply",
  SELECT_ALL: "Select All",
  DESELECT_ALL: "Deselect All",
} as const;

/**
 * Success messages for CRUD operations
 */
export const SuccessMessages = {
  // Generic success
  SUCCESS: "Operation completed successfully.",
  LOGIN_SUCCESS: "Logged in successfully.",

  // CRUD operation success
  CREATE_SUCCESS: "Created successfully.",
  UPDATE_SUCCESS: "Updated successfully.",
  DELETE_SUCCESS: "Deleted successfully.",

  // Feature-specific success messages
  STUDENT: {
    CREATE_SUCCESS: "Student created successfully.",
    UPDATE_SUCCESS: "Student updated successfully.",
    DELETE_SUCCESS: "Student deleted successfully.",
    BULK_UPLOAD_SUCCESS: "Students uploaded successfully.",
    REACTIVATE_SUCCESS: "Student reactivated successfully.",
    TEMP_PASSWORD_SET:
      "New temporary password set. The student must change it at next login.",
    PASSWORDS_RESET:
      "Passwords reset. The file with the new passwords is downloading.",
    PASSWORDS_DOWNLOADED: "Passwords file downloaded.",
  },

  TEACHER: {
    CREATE_SUCCESS: "Teacher created successfully.",
    UPDATE_SUCCESS: "Teacher updated successfully.",
    DELETE_SUCCESS: "Teacher deleted successfully.",
    BULK_UPLOAD_SUCCESS: "Teachers uploaded successfully.",
    REACTIVATE_SUCCESS: "Teacher reactivated successfully.",
    VERIFICATION_LINK_SENT: "Verification link sent successfully.",
  },

  CLASS: {
    CREATE_SUCCESS: "Class created successfully.",
    UPDATE_SUCCESS: "Class updated successfully.",
    DELETE_SUCCESS: "Class deleted successfully.",
    BULK_UPLOAD_SUCCESS: "Classes uploaded successfully.",
    REACTIVATE_SUCCESS: "Class reactivated successfully.",
  },

  SUBJECT: {
    CREATE_SUCCESS: "Subject created successfully.",
    UPDATE_SUCCESS: "Subject updated successfully.",
    DELETE_SUCCESS: "Subject deleted successfully.",
    BULK_UPLOAD_SUCCESS: "Subjects uploaded successfully.",
    REACTIVATE_SUCCESS: "Subject reactivated successfully.",
  },

  ATTENDANCE: {
    MARK_SUCCESS: "Attendance marked successfully.",
    BULK_MARK_SUCCESS: "Attendance marked for all students successfully.",
    APPROVE_SUCCESS: "Attendance approved successfully.",
    UPDATE_SUCCESS: "Attendance updated successfully.",
    TIMESHEET_SUBMIT_SUCCESS: "Timesheet submitted successfully.",
    TIMESHEET_APPROVE_SUCCESS: "Timesheet approved successfully.",
    TIMESHEET_REJECT_SUCCESS: "Timesheet rejected successfully.",
    TIMESHEET_REVIEW_SUCCESS: "Timesheet reviewed successfully.",
  },

  EXAM_SESSION: {
    CREATE_SUCCESS: "Exam session created successfully.",
    UPDATE_SUCCESS: "Exam session updated successfully.",
    DELETE_SUCCESS: "Exam session deleted successfully.",
    REACTIVATE_SUCCESS: "Exam session reactivated successfully.",
  },

  EXAM: {
    CREATE_SUCCESS: "Exam created successfully.",
    UPDATE_SUCCESS: "Exam updated successfully.",
    DELETE_SUCCESS: "Exam deleted successfully.",
    REACTIVATE_SUCCESS: "Exam reactivated successfully.",
  },

  MARK: {
    CREATE_SUCCESS: "Mark recorded successfully.",
    UPDATE_SUCCESS: "Mark updated successfully.",
    DELETE_SUCCESS: "Mark deleted successfully.",
    BULK_CREATE_SUCCESS: "Marks recorded for multiple students successfully.",
  },

  HOLIDAY: {
    CREATE_SUCCESS: "Holiday created successfully.",
    UPDATE_SUCCESS: "Holiday updated successfully.",
    DELETE_SUCCESS: "Holiday deleted successfully.",
    BULK_UPLOAD_SUCCESS: "Holidays uploaded successfully.",
  },

  EXCEPTIONAL_WORK: {
    CREATED: "Exception created successfully.",
    UPDATED: "Exception updated successfully.",
    DELETED: "Exception deleted successfully.",
  },

  ORGANIZATION: {
    CREATE_SUCCESS: "Organization created successfully.",
    UPDATE_SUCCESS: "Organization updated successfully.",
    ADDRESS_UPDATE_SUCCESS: "Organization address updated successfully.",
  },

  PREFERENCES: {
    UPDATED: "Preferences updated successfully.",
    ACADEMIC_YEAR_UPDATED:
      "Academic year settings have been updated successfully.",
    WORKING_DAY_POLICY_UPDATED:
      "Working day policy has been updated successfully.",
  },

  LEAVE: {
    REQUEST_SUBMITTED: "Leave request submitted successfully.",
    REQUEST_UPDATED: "Leave request updated successfully.",
    REQUEST_CANCELLED: "Leave request cancelled successfully.",
    REQUEST_APPROVED: "Leave request approved successfully.",
    REQUEST_REJECTED: "Leave request rejected successfully.",
    ALLOCATION_DELETED: "Leave allocation deleted successfully.",
    BALANCE_ADDED: "Leave balance added successfully.",
    BALANCE_UPDATED: "Leave balance updated successfully.",
    BALANCE_DELETED: "Leave balance deleted successfully.",
  },

  TIMETABLE: {
    GROUP_CREATED: "Class group created successfully.",
    GROUP_UPDATED: "Class group updated successfully.",
    GROUP_DELETED: "Class group deleted successfully.",
    CLASS_ADDED: "Class added to group successfully.",
    CLASS_REMOVED: "Class removed from group successfully.",
    SLOTS_SAVED: "Time slots saved successfully.",
    DAY_CLEARED: "Day slots cleared successfully.",
    ENTRY_CREATED: "Timetable entry saved successfully.",
    ENTRY_DELETED: "Timetable entry removed successfully.",
  },

  PROFILE: {
    UPDATED: "Profile updated successfully.",
    PASSWORD_CHANGED: "Password changed successfully.",
    EMAIL_UPDATED: "Email updated successfully.",
    PHONE_UPDATED: "Phone updated successfully.",
    OTP_SENT: "OTP sent successfully.",
    PHOTO_UPLOADED: "Profile photo uploaded successfully.",
    PHOTO_DELETED: "Profile photo removed successfully.",
    SYNC_OTP_SENT: "Verification code sent to your email.",
    PROFILES_SYNCED: "Profiles synced successfully.",
  },

  AUTH: {
    OTP_SENT: "OTP sent successfully.",
    OTP_RESENT: "New verification code sent successfully.",
    PASSWORD_RESET_REQUESTED:
      "If this account is registered with us, a password reset code has been sent to it.",
    PASSWORD_RESET_NO_CODE_HELP:
      "No code after a few minutes? Check the spelling above and your spam folder, try your username instead, or ask your school office.",
    PASSWORD_RESET_SUCCESS: "Password reset successful.",
    LOGIN_SUCCESS: "Logged in successfully.",
    LOGOUT_SUCCESS: "Logged out successfully.",
    ADMIN_EMAIL_VERIFIED: "Admin email verified successfully.",
    ADMIN_PHONE_OTP_SENT: "OTP sent to administrator mobile number.",
    ADMIN_PHONE_VERIFIED: "Administrator mobile number verified successfully.",
    ORG_EMAIL_VERIFIED: "Organization email verified successfully.",
    EMAIL_VERIFICATION_COMPLETE: "Email verification complete.",
  },

  FILES: {
    TEMPLATE_DOWNLOADED: "Template downloaded successfully.",
    UPLOAD_SUCCESS: "File uploaded successfully.",
    DOWNLOAD_SUCCESS: "File downloaded successfully.",
  },

  LOCATION: {
    AUTO_FILLED: "Location details auto-filled from pincode.",
  },
} as const;

/**
 * Signing out everywhere: "Log out of all devices", and the sign-out that follows
 * every password change (the backend ends every session, this one included).
 */
export const SessionSecurityText = {
  TITLE: "Log out of all devices",
  DESCRIPTION:
    "Sign out of EduCard everywhere: every browser, Chrome profile, phone and tablet, " +
    "this one included. Use it after using a shared computer or losing a device.",
  BUTTON: "Log out of all devices",
  CONFIRM_TITLE: "Log out of all devices?",
  CONFIRM_DESCRIPTION:
    "You will be signed out everywhere, including here, and will need your password to " +
    "sign in again.",
  CONFIRM_BUTTON: "Log out everywhere",
  CANCEL_BUTTON: "Cancel",
  SUCCESS: "You have been signed out of all devices.",
  FAILED: "Could not sign out of all devices. Please try again.",
  SESSION_ENDED: "Your session has ended. Please log in again.",
  PASSWORD_CHANGED:
    "Password changed. You have been signed out of all devices; please log in again.",
  PROFILE_SYNC_PASSWORD_CHANGED:
    "Profiles synced and password updated. You have been signed out of all devices; " +
    "please log in again with your new password.",
} as const;

/**
 * Students who share one login email (Sync Profiles and Switch Profile): the family
 * uses one password for all of them, or a different one for each.
 */
export const FamilyProfilesText = {
  CHOICE_LABEL: "Password for these profiles",
  SAME_PASSWORD: "Same password for all",
  SAME_PASSWORD_HINT:
    "Every profile gets this student's password, and their old passwords stop working. " +
    "You switch between them without a password.",
  SEPARATE_PASSWORDS: "Different password for each",
  SEPARATE_PASSWORDS_HINT:
    "Every profile keeps its own password. You enter it each time you switch, and the " +
    "profile you leave is signed out on this device.",
  INTRO: "Choose another linked student profile to switch to.",
  PASSWORD_LABEL: (name: string) => `Password for ${name}`,
  PASSWORD_REQUIRED: "Please enter the password.",
  SIGN_OUT_NOTICE: (current: string, target: string) =>
    `${current} and ${target} have different passwords. When you switch, ${current} is ` +
    "signed out on this device only; other devices stay signed in. To switch without a " +
    'password, choose "Same password for all" in Sync Profiles.',
  SWITCH_FAILED: "Unable to switch profile.",
} as const;

/**
 * Confirmation messages for user actions
 */
export const ConfirmationMessages = {
  DELETE: "Are you sure you want to delete this item?",
  DELETE_MULTIPLE: "Are you sure you want to delete these items?",
  CANCEL: "Are you sure you want to cancel? Any unsaved changes will be lost.",
  LOGOUT: "Are you sure you want to logout?",

  STUDENT: {
    DELETE: "Are you sure you want to delete this student?",
    REACTIVATE: "Are you sure you want to reactivate this student?",
  },

  TEACHER: {
    DELETE: "Are you sure you want to delete this teacher?",
    REACTIVATE: "Are you sure you want to reactivate this teacher?",
  },

  CLASS: {
    DELETE: "Are you sure you want to delete this class?",
    REACTIVATE: "Are you sure you want to reactivate this class?",
  },

  SUBJECT: {
    DELETE: "Are you sure you want to delete this subject?",
    REACTIVATE: "Are you sure you want to reactivate this subject?",
  },

  HOLIDAY: {
    DELETE: "Are you sure you want to delete this holiday?",
  },
} as const;

/**
 * Validation messages for form fields
 */
export const ValidationMessages = {
  // Generic field validation
  REQUIRED: "This field is required.",

  // Select field validations
  SELECT_EXAM_SESSION: "Please select an exam session.",
  SELECT_SUBJECT: "Please select a subject.",
  SELECT_STATUS: "Please select a status.",
  SELECT_CLASS: "Please select a class.",
  SELECT_ACADEMIC_YEAR: "Please select an academic year.",
  SELECT_LEAVE_TYPE: "Please select a leave type.",
  SELECT_DATE: "Please select a date.",
  SELECT_START_END_DATE: "Please select start and end dates.",

  // Input field validations
  ENTER_NAME: "Please enter a name.",
  ENTER_DESCRIPTION: "Please enter a description.",
  ENTER_MAX_MARKS: "Please enter maximum marks.",
  ENTER_PASSING_MARKS: "Please enter passing marks.",

  // Date validations
  INVALID_DATE_RANGE: "Start date must be before or equal to end date.",
  DATE_REQUIRED: "Please select a date.",

  // Numeric validations
  MARKS_EXCEED_MAXIMUM: "Marks obtained cannot exceed maximum marks.",
  INVALID_MARKS: "Please enter valid marks.",

  // Exam validations
  EXAM: {
    SELECT_SESSION: "Please select an exam session.",
    SELECT_SUBJECT: "Please select a subject.",
    SELECT_STATUS: "Please select a status.",
    SELECT_CLASS: "Please select a class.",
    SELECT_AT_LEAST_ONE_SUBJECT: "Please select at least one subject.",
    DATE_IS_HOLIDAY:
      "The selected date falls on a holiday. Please select a working day.",
    DATE_OUTSIDE_SESSION:
      "The exam date must be within the session date range.",
    MARKS_LESS_THAN_ZERO: "Marks cannot be less than 0.",
    MARKS_EXCEED_MAX: "Marks cannot exceed the maximum marks.",
    MARKS_INVALID_RANGE: "Marks must be between 0 and maximum marks.",
  },

  // Exam Session validations
  EXAM_SESSION: {
    ENTER_NAME: "Please enter exam session name.",
    SELECT_TYPE: "Please select exam session type.",
    SELECT_ACADEMIC_YEAR: "Please select an academic year.",
  },
} as const;

/**
 * Form placeholder texts
 */
export const FormPlaceholders = {
  // Generic
  SEARCH: "Search...",
  SELECT: "Select...",
  SELECT_OPTION: "Select an option",
  ENTER_VALUE: "Enter value",
  TYPE_TO_SEARCH: "Type to search...",

  // User fields
  EMAIL: "Enter email address",
  PASSWORD: "Enter password",
  CONFIRM_PASSWORD: "Confirm password",
  FIRST_NAME: "Enter first name",
  LAST_NAME: "Enter last name",
  FULL_NAME: "Enter full name",
  PHONE: "Enter phone number",
  DATE_OF_BIRTH: "Select date of birth",
  ENTER_EMAIL: "Enter email address",
  ENTER_FIRST_NAME: "Enter first name",
  ENTER_LAST_NAME: "Enter last name",
  ENTER_PHONE_NUMBER: "Enter phone number",

  // Address fields
  STREET_ADDRESS: "Enter street address",
  ADDRESS_LINE_2: "Apartment, suite, etc. (optional)",
  CITY: "Enter city",
  STATE: "Enter state",
  ZIP_CODE: "Enter ZIP/postal code",
  COUNTRY: "Enter country",

  // Student fields
  ROLL_NUMBER: "Enter roll number",
  ENTER_ROLL_NUMBER: "Enter roll number",
  ADMISSION_NUMBER: "Enter admission number",
  ENTER_ADMISSION_NUMBER: "Enter admission number",
  GUARDIAN_NAME: "Enter guardian name",
  ENTER_GUARDIAN_NAME: "Enter guardian name",
  GUARDIAN_PHONE: "Enter guardian phone",
  ENTER_GUARDIAN_PHONE: "Enter guardian phone",
  GUARDIAN_EMAIL: "Enter guardian email",
  ENTER_GUARDIAN_EMAIL: "Enter guardian email",
  MEDICAL_CONDITIONS: "Enter medical conditions (if any)",
  ENTER_ADDITIONAL_NOTES: "Enter additional notes",
  ENTER_PREVIOUS_SCHOOL_NAME: "Enter previous school name",
  ENTER_PREVIOUS_CLASS: "Enter previous class",
  ENTER_PREVIOUS_SCHOOL_ADDRESS: "Enter previous school address",

  // Teacher fields
  EMPLOYEE_ID: "Enter employee ID",
  ENTER_EMPLOYEE_ID: "e.g., EMP001",
  DESIGNATION: "Enter designation",
  DESIGNATION_EXAMPLE: "e.g., Senior Teacher, HOD",
  SPECIALIZATION: "Enter specialization",
  SPECIALIZATION_EXAMPLE: "e.g., Mathematics, Physics",
  QUALIFICATION: "Enter highest qualification",
  QUALIFICATION_EXAMPLE: "e.g., M.Sc., B.Ed.",
  EXPERIENCE_YEARS: "Enter years of experience",
  ENTER_YEARS_OF_EXPERIENCE: "e.g., 5",
  ENTER_CONTACT_NAME: "Enter emergency contact name",
  ENTER_CONTACT_PHONE: "Enter emergency contact phone",

  // Class fields
  CLASS_NAME: "Enter class name",
  SECTION_NAME: "Enter section name",
  CLASS_SECTION_EXAMPLE: "e.g., 1, 2, 3 or I, II, III",
  ROOM_NUMBER: "Enter room number",
  CAPACITY: "Enter capacity",
  ENTER_CLASS_CAPACITY: "Enter maximum student capacity",
  CLASS_INFO: "Enter any additional information about this class",

  // Subject fields
  SUBJECT_NAME: "Enter subject name",
  SUBJECT_CODE: "Enter subject code",
  SUBJECT_INFO: "Enter any additional information about this subject",

  // Selection fields
  SELECT_CLASS: "Select class",
  SELECT_SUBJECT: "Select subject",
  SELECT_TEACHER: "Select teacher",
  SELECT_USER: "Select user",
  SELECT_CLASS_TEACHER: "Select class teacher",

  // Leave fields
  REASON: "Enter reason",
  COMMENTS: "Enter comments",
  REMARKS: "Enter remarks (optional)",
  SELECT_LEAVE_TYPE: "Select leave type",
  SEARCH_LEAVE_TYPES: "Search leave types...",
  SELECT_LEAVE_ALLOCATION_POLICY: "Select leave allocation policy",
  ENTER_LEAVE_REASON: "Enter reason for leave...",
  ENTER_ALLOCATED_DAYS: "Enter total days allocated",
  ENTER_CARRY_FORWARD_DAYS: "Enter maximum carry forward days",

  // Organization fields
  ORGANIZATION_NAME: "Enter organization name",
  ORGANIZATION_CODE: "Enter organization code",
  ORG_NAME_EXAMPLE: "e.g., Springfield Academy",
  ORG_EMAIL_EXAMPLE: "e.g., info@school.com",
  PHONE_EXAMPLE: "e.g., 9876543210",
  REGISTRATION_NUMBER_EXAMPLE: "e.g., REG-2024-001",
  CIN_EXAMPLE: "e.g., U80302RJ2024PTC123456",
  GSTIN_EXAMPLE: "e.g., 08AABCU9603R1ZM",
  WEBSITE_EXAMPLE: "e.g., https://www.school.com",

  // OTP
  OTP: "Enter 6-digit OTP",
  ENTER_OTP_6_DIGIT: "Enter 6-digit OTP",
  OTP_MASK: "------",

  // Email
  EMAIL_EXAMPLE: "example@email.com",
  ADMIN_EMAIL_EXAMPLE: "admin@school.com",
  SCHOOL_EMAIL_EXAMPLE: "info@school.com",

  // Names
  FIRST_NAME_EXAMPLE: "e.g., John",
  LAST_NAME_EXAMPLE: "e.g., Smith",

  // Organization/School
  ENTER_SCHOOL_NAME: "Enter school name",
  WEBSITE_GENERIC_EXAMPLE: "e.g., https://www.school.com",

  // Password / sign-in
  CREATE_STRONG_PASSWORD: "Create a strong password",
  REENTER_NEW_PASSWORD: "Re-enter new password",
  ENTER_USERNAME_OR_EMAIL: "Enter username or email",
  ENTER_PASSWORD: "Enter password",
  ENTER_CURRENT_PASSWORD: "Enter current password",
  ENTER_NEW_PASSWORD: "Enter new password",

  // Leave policy / requests
  LEAVE_POLICY_NAME_EXAMPLE: "e.g., Teachers Casual Leave 2026",
  LEAVE_POLICY_DETAILS: "Describe who this policy applies to and any rules",
  MAX_CARRY_FORWARD_DAYS: "Enter maximum carry forward days",
  PROVIDE_CANCELLATION_REASON: "Tell us why you are cancelling this request",

  // Academic year
  ACADEMIC_YEAR_EXAMPLE: "e.g., 2026-27",

  // Search
  SEARCH_CLASSES: "Search classes...",
  SEARCH_STUDENTS: "Search students...",
  SEARCH_TEACHERS: "Search teachers...",
  SEARCH_USERS: "Search users...",

  // Date
  SELECT_DATE: "Select date",
  SELECT_START_DATE: "Select start date",
  SELECT_END_DATE: "Select end date",
  PICK_A_DATE: "Pick a date",
} as const;

/**
 * Attendance UI text
 */
export const AttendanceUiText = {
  // Page titles
  MARK_ATTENDANCE: "Mark Attendance",
  VIEW_ATTENDANCE: "View Attendance",
  ATTENDANCE_REPORT: "Attendance Report",
  MY_ATTENDANCE: "My Attendance",
  TIMESHEET: "Timesheet",
  SUMMARY_PAGE_TITLE: "Attendance Summary",
  SUMMARY_PAGE_DESC: "Today's attendance overview across all classes",
  LOADING_ATTENDANCE: "Loading attendance...",

  // Form labels
  CLASS_LABEL: "Class",
  DATE_LABEL: "Date",
  SELECT_CLASS_PLACEHOLDER: "Select a class",
  SELECT_DATE_PLACEHOLDER: "Select a date",

  // Status labels
  PRESENT: "Present",
  ABSENT: "Absent",
  LATE: "Late",
  HALF_DAY: "Half Day",
  ON_LEAVE: "On Leave",
  HOLIDAY: "Holiday",
  NOT_MARKED: "Not Marked",

  // Actions
  MARK_ALL_PRESENT: "Mark All Present",
  MARK_ALL_ABSENT: "Mark All Absent",
  SUBMIT_ATTENDANCE: "Submit Attendance",
  UPDATE_ATTENDANCE: "Update Attendance",
  CHECK_IN: "Check In",
  CHECK_OUT: "Check Out",

  // Messages
  SELECT_CLASS: "Please select a class",
  SELECT_DATE: "Please select a date",
  NO_STUDENTS: "No students found in this class",
  ATTENDANCE_SUBMITTED: "Attendance submitted successfully",
  ATTENDANCE_UPDATED: "Attendance updated successfully",
  ALREADY_MARKED: "Attendance already marked for this date",
  EDIT_ATTENDANCE: "Edit Attendance",

  // Summary labels
  TOTAL_STUDENTS: "Total Students",
  TOTAL_PRESENT: "Total Present",
  TOTAL_ABSENT: "Total Absent",
  ATTENDANCE_PERCENTAGE: "Attendance %",
  WORKING_DAYS: "Working Days",
  DAYS_PRESENT: "Days Present",
  DAYS_ABSENT: "Days Absent",

  // Period selection
  PERIOD_LABEL: "Period",
  PERIOD_MORNING: "Morning",
  PERIOD_AFTERNOON: "Afternoon",
  PERIOD_FULL_DAY: "Full Day",

  // Table headers
  ROLL_NO: "Roll No",
  STUDENT_NAME: "Name",
  REMARKS: "Remarks",
  LEAVE_PENDING: "Leave Pending",
  ADD_REMARKS: "Add remarks...",

  // Date validation
  NOT_WORKING_DAY: "This is not a working day",

  // Timesheet
  SUBMIT_TIMESHEET: "Submit Timesheet",
  APPROVE_TIMESHEET: "Approve Timesheet",
  REJECT_TIMESHEET: "Reject Timesheet",
  TIMESHEET_PENDING: "Pending Review",
  TIMESHEET_APPROVED: "Approved",
  TIMESHEET_REJECTED: "Rejected",

  // Fee Management
  FEE_AMOUNT: "Enter fee amount",
  FEE_COMPONENT_NAME: "Enter component name",
  DISCOUNT_PERCENTAGE: "Enter discount percentage (0-100)",
  PAYMENT_AMOUNT: "Enter payment amount",
  UTR_NUMBER: "Enter UTR/Transaction reference",
  CHEQUE_NUMBER: "Enter cheque number",
  BANK_NAME: "Enter bank name",
  REFERRAL_CODE: "Enter referral code (optional)",
  REFERRAL_NAME: "Enter referral name (optional)",
  DISCOUNT_REASON: "Enter reason for discount",
  PAYMENT_REMARKS: "Add payment notes (optional)",

  // Feature status
  COMING_SOON: "Coming Soon",
  FEATURE_IN_PROGRESS:
    "This feature is currently under development and will be available soon.",
} as const;

/**
 * Info messages for various features
 */
export const InfoMessages = {
  CLASS_TEACHER: {
    BULK_UPLOAD_STUDENTS:
      "As a class teacher, students will be uploaded to your assigned class only.",
    BULK_UPLOAD_SUBJECTS:
      "As a class teacher, subjects will be uploaded to your assigned class only.",
  },
  ADMIN: {
    BULK_UPLOAD_INFO: "Upload data for any class in your organization.",
  },
  FEE: {
    DISCOUNT_INFO: "Discount will be applied to the base amount.",
    PAYMENT_CONFIRMATION:
      "Payment confirmation will be sent to parent via email.",
    REMINDER_INFO: "Reminder will be sent via the selected channel.",
    OVERDUE_WARNING:
      "This fee is overdue. Please clear the dues at the earliest.",
  },
} as const;

export type ErrorMessagesType = typeof ErrorMessages;
export type SuccessMessagesType = typeof SuccessMessages;
export type ConfirmationMessagesType = typeof ConfirmationMessages;
export type ValidationMessagesType = typeof ValidationMessages;
export type FormPlaceholdersType = typeof FormPlaceholders;
export type AttendanceUiTextType = typeof AttendanceUiText;
export type InfoMessagesType = typeof InfoMessages;
