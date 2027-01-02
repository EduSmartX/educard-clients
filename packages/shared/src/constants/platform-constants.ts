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

/**
 * The profile picture rules, in plain words. The server checks each one on upload
 * (`face_photo_service`) and says which failed, so this list only tells people up front.
 */
export const PROFILE_PHOTO_RULES = [
  "It is printed on the ID card, so take it like a passport photo: a recent photo of you alone, head and shoulders, face in the centre.",
  "Sit or stand upright, awake, with both eyes fully open, looking straight at the camera and head level (not lying down, tilted or looking up or down).",
  "Clear glasses are fine; no sunglasses, mask or cap.",
  "Good, even light: not too dark, no harsh glare, in focus and not blurry.",
  "A plain, uncluttered background works best.",
  "Not a photo of an ID card, document, screen or another photo.",
  "JPG, PNG or WEBP, at least 400 × 400 pixels and up to 5 MB.",
] as const;
