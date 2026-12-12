/**
 * EduCard platform console constants (filters and labels).
 * Values match the backend; shared so the mobile console can reuse them later.
 */

export const ORGANIZATION_APPROVAL_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export const ORGANIZATION_APPROVAL_STATUS_OPTIONS = [
  { value: ORGANIZATION_APPROVAL_STATUS.PENDING, label: "Pending approval" },
  { value: ORGANIZATION_APPROVAL_STATUS.APPROVED, label: "Approved" },
  { value: ORGANIZATION_APPROVAL_STATUS.REJECTED, label: "Rejected" },
] as const;

export const EDUCARD_ROLE_OPTIONS = [
  { value: "educard_agent", label: "EduCard Agent" },
  { value: "educard_engineer", label: "EduCard Engineer" },
  { value: "educard_admin", label: "EduCard Admin" },
] as const;

/** Complaint list filter on who works the ticket (backend `?assigned_to=`). */
export const TICKET_ASSIGNEE_FILTER = {
  ME: "me",
  UNASSIGNED: "unassigned",
} as const;

/** School roles a ticket can come from (backend `UserRoles`). */
export const SCHOOL_ROLE_OPTIONS = [
  { value: "admin", label: "Admin (Principal)" },
  { value: "teacher", label: "Teacher" },
  { value: "school_staff", label: "School Staff" },
  { value: "student", label: "Student / Parent" },
] as const;

/** Upper bound for the approximate student count asked at registration. */
export const MAX_APPROX_STUDENT_COUNT = 100000;
