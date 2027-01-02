/**
 * EduCard platform console display rules, shared by the web console and the mobile
 * app so a school, person or ticket gets the same label and colour everywhere.
 * Colours are tone names; each app maps a tone to its own styles.
 */

import { DateFormats } from "../constants/date-formats";
import { FEEDBACK_STATUS } from "../constants/feedback-constants";
import type { SchoolResource } from "../api/platform";
import { formatDate } from "./date-format";
import { EDUCARD_ROLES, USER_ROLES } from "../constants/user-constants";
import type {
  EducardStaff,
  PlatformOrderDetail,
  PlatformOrganizationRow,
  PlatformTerritory,
} from "../types/platform";

export type PlatformTone =
  | "violet"
  | "teal"
  | "blue"
  | "amber"
  | "emerald"
  | "rose"
  | "slate";

// Roles ----------------------------------------------------------------------------

/** Any EduCard company user: uses the platform console, not a school portal. */
export function isPlatformRole(role: string | null | undefined): boolean {
  return EDUCARD_ROLES.includes(role?.toLowerCase() ?? "");
}

// Numbers, dates and words -----------------------------------------------------------

/** "category" → "categories", "value type" → "value types". */
export function plural(label: string): string {
  return /[^aeiou]y$/i.test(label) ? `${label.slice(0, -1)}ies` : `${label}s`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN").format(value);
}

/** 1 → "1 school", 1200 → "1,200 schools". */
export function countOf(count: number, label: string): string {
  const noun = count === 1 ? label : plural(label);
  return `${formatNumber(count)} ${noun}`;
}

/** Whole percent of `part` in `total`, or null when there is no total. */
export function percentOf(part: number, total: number | null | undefined) {
  return total ? Math.round((part / total) * 100) : null;
}

/**
 * Students added against the size the school declared at registration:
 * "240 of ~850 students (28%)", or "240 students" when nothing was declared.
 */
export function studentsVsDeclared(
  added: number,
  declared: number | null | undefined,
): string {
  if (!declared) {
    return countOf(added, "student");
  }
  return `${formatNumber(added)} of ~${formatNumber(declared)} students (${percentOf(added, declared)}%)`;
}

/** "05 Mar 2026, 03:30 PM", or "—" when there is no value. */
export function formatDateTime(value: string | null | undefined): string {
  return formatDate(value, DateFormats.SHORT_DATETIME, "—");
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** Plain English fallback for engines without Intl.RelativeTimeFormat (Hermes on Android). */
function formatRelativeUnit(
  amount: number,
  unit: Intl.RelativeTimeFormatUnit,
): string {
  const count = Math.abs(amount);
  const label = `${count} ${unit}${count === 1 ? "" : "s"}`;
  return amount < 0 ? `${label} ago` : `in ${label}`;
}

/** "3 days ago", "in 2 hours", or "just now". */
export function formatRelative(value: string | null | undefined): string {
  if (!value) {
    return "Never";
  }
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  const formatter =
    typeof Intl.RelativeTimeFormat === "function"
      ? new Intl.RelativeTimeFormat("en", { numeric: "auto" })
      : null;
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) {
      const amount = Math.round(seconds / size);
      return formatter
        ? formatter.format(amount, unit)
        : formatRelativeUnit(amount, unit);
    }
  }
  return "just now";
}

/** "Mar 2026" from "2026-03-01". */
export function formatMonth(value: string): string {
  return formatDate(value, DateFormats.MONTH_YEAR);
}

/** Title-case a backend code such as "state_board" → "State Board". */
export function humanize(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Territory master rows as filter options (value = public id). */
export function territoryOptions(territories: PlatformTerritory[]) {
  return territories.map((territory) => ({
    value: territory.public_id,
    label: territory.name,
  }));
}

// Avatars ----------------------------------------------------------------------------

/**
 * Two initials from a name ("Green Valley School" → "GV"), taken by code point so a
 * letter outside the basic plane is never cut in half.
 */
export function nameInitials(name: string): string {
  const words = name
    .replaceAll(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean);
  const first = [...(words[0] ?? "?")];
  const letters =
    words.length > 1
      ? `${first[0]}${[...words[1]][0]}`
      : first.slice(0, 2).join("");
  return letters.toUpperCase();
}

/** A stable index picked from the name, so a school or person keeps its colour. */
export function nameColourIndex(name: string, colours: number): number {
  const hash = [...name].reduce(
    (sum, char) => sum + (char.codePointAt(0) ?? 0),
    0,
  );
  return hash % colours;
}

// Statuses and tones -----------------------------------------------------------------

export interface PlatformStatus {
  tone: PlatformTone;
  label: string;
}

type SchoolState = Pick<
  PlatformOrganizationRow,
  "approval_status" | "is_active"
>;

/** One status per school: rejected / pending approval / inactive / active. */
export function schoolStatus({
  approval_status: status,
  is_active: isActive,
}: SchoolState): PlatformStatus {
  if (status === "rejected") {
    return { tone: "rose", label: "Rejected" };
  }
  if (status === "pending") {
    return { tone: "amber", label: "Pending approval" };
  }
  return isActive
    ? { tone: "emerald", label: "Active" }
    : { tone: "slate", label: "Inactive" };
}

/** Deleted / inactive / waiting for the invite to be used / active. */
export function staffStatus(
  staff: Pick<EducardStaff, "is_active" | "invite_pending"> &
    Partial<Pick<EducardStaff, "is_deleted">>,
  inviteLabel = "Invite sent",
): PlatformStatus {
  if (staff.is_deleted) {
    return { tone: "rose", label: "Deleted" };
  }
  if (!staff.is_active) {
    return { tone: "slate", label: "Inactive" };
  }
  if (staff.invite_pending) {
    return { tone: "amber", label: inviteLabel };
  }
  return { tone: "emerald", label: "Active" };
}

/**
 * The status worth flagging on a staff row: deleted, inactive or waiting to set a
 * password. Plain active accounts (the usual case) get no badge.
 */
export function staffAttention(
  staff: Pick<EducardStaff, "is_active" | "invite_pending" | "is_deleted">,
  inviteLabel = "Invite sent",
): PlatformStatus | null {
  const status = staffStatus(staff, inviteLabel);
  return status.label === "Active" ? null : status;
}

export const STAFF_ROLE_TONES: Record<string, PlatformTone> = {
  [USER_ROLES.EDUCARD_ADMIN]: "violet",
  [USER_ROLES.EDUCARD_AGENT]: "blue",
  [USER_ROLES.EDUCARD_ENGINEER]: "amber",
};

/** Ticket status colours, the same everywhere a ticket appears. */
export const TICKET_STATUS_TONES: Record<string, PlatformTone> = {
  [FEEDBACK_STATUS.OPEN]: "rose",
  [FEEDBACK_STATUS.IN_PROGRESS]: "amber",
  [FEEDBACK_STATUS.RESOLVED]: "emerald",
  [FEEDBACK_STATUS.CLOSED]: "slate",
};

export const TICKET_TYPE_TONES: Record<string, PlatformTone> = {
  complaint: "rose",
  improvement: "blue",
  suggestion: "violet",
};

/** Open → In progress → Resolved → Closed. */
export const TICKET_STATUS_FLOW = [
  FEEDBACK_STATUS.OPEN,
  FEEDBACK_STATUS.IN_PROGRESS,
  FEEDBACK_STATUS.RESOLVED,
  FEEDBACK_STATUS.CLOSED,
] as const;

/** Backend pill styles (ok / warn / bad / off; anything else is blue). */
const PILL_TONES: Record<string, PlatformTone> = {
  ok: "emerald",
  warn: "amber",
  bad: "rose",
  off: "slate",
};

export const pillTone = (style: string | undefined): PlatformTone =>
  PILL_TONES[style ?? ""] ?? "blue";

// Category colours, assigned in order so each choice of a field keeps one colour.
const CATEGORY_TONES: PlatformTone[] = [
  "violet",
  "blue",
  "amber",
  "teal",
  "rose",
  "emerald",
];

/** A stable colour for the n-th choice of a field. */
export const toneForIndex = (index: number): PlatformTone => {
  const size = CATEGORY_TONES.length;
  return CATEGORY_TONES[((index % size) + size) % size];
};

// Agents and territories -------------------------------------------------------------

/** Whether the agent covers the school's territory (agents can cover several). */
export function coversTerritory(
  person: Pick<EducardStaff, "profile">,
  territory: string,
): boolean {
  return (
    !!territory &&
    (person.profile?.territories ?? []).some(
      (item) => item.public_id === territory,
    )
  );
}

/** Agents covering the territory first, everyone else after (order kept). */
export function sortAgentsForTerritory<T extends Pick<EducardStaff, "profile">>(
  agents: T[],
  territory: string,
): T[] {
  return [...agents].sort(
    (a, b) =>
      Number(coversTerritory(b, territory)) -
      Number(coversTerritory(a, territory)),
  );
}

/** "EC00012 · Guntur, Tenali · 4 schools": how an agent is described in pickers. */
export function agentSummary(person: EducardStaff): string {
  const territories =
    person.profile?.territories.map((item) => item.name) ?? [];
  return [
    person.profile?.employee_code,
    territories.join(", "),
    countOf(person.assigned_organization_count, "school"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Whether the chosen agent covers the school's territory, for a hint under the picker. */
export function agentFit(
  agent: Pick<EducardStaff, "profile"> | undefined,
  territory: string,
): PlatformStatus | null {
  if (!agent || !territory) {
    return null;
  }
  return coversTerritory(agent, territory)
    ? { tone: "emerald", label: "Covers this territory" }
    : { tone: "amber", label: "Works outside this territory" };
}

// A school's own data (teachers, classes, subjects, students) --------------------------

export const SCHOOL_RESOURCES: readonly SchoolResource[] = [
  "teachers",
  "classes",
  "subjects",
  "students",
];

/** The words each school data list uses. */
export const SCHOOL_RESOURCE_COPY: Record<
  SchoolResource,
  {
    label: string;
    noun: string;
    searchPlaceholder: string;
    emptyMessage: string;
  }
> = {
  teachers: {
    label: "Teachers",
    noun: "teacher",
    searchPlaceholder: "Search teachers by name or employee ID...",
    emptyMessage: "No teachers added yet",
  },
  classes: {
    label: "Classes",
    noun: "class",
    searchPlaceholder: "Search classes...",
    emptyMessage: "No classes created yet",
  },
  subjects: {
    label: "Subjects",
    noun: "subject",
    searchPlaceholder: "Search subjects or classes...",
    emptyMessage: "No subjects assigned yet",
  },
  students: {
    label: "Students",
    noun: "student",
    searchPlaceholder: "Search by name, roll or admission no...",
    emptyMessage: "No students added yet",
  },
};

export const SCHOOL_DATA_PRIVACY_NOTE = "Phone numbers are masked for privacy";

// Confirm dialogs (same wording on web and mobile) ------------------------------------

export type OrganizationDecision = "approve" | "reject";

/** The approve (optional note) / reject (reason required) dialog for a school. */
export function organizationDecisionCopy(
  decision: OrganizationDecision,
  name: string,
) {
  const approve = decision === "approve";
  return {
    title: approve ? `Approve ${name}?` : `Reject ${name}?`,
    description: approve
      ? "The school can log in and start using EduCard. Its admin is emailed."
      : "The school cannot log in. Its admin is emailed with your reason.",
    confirmLabel: approve ? "Approve" : "Reject",
    reasonLabel: approve ? "Note" : "Reason for rejection",
    placeholder: approve
      ? "Verified documents over a call with the principal"
      : "What the school needs to fix before registering again",
    required: !approve,
  };
}

/** Who is told when EduCard cancels an order, for the cancel dialog. */
export function orderCancelMessage(
  cancel: PlatformOrderDetail["cancel"],
): string {
  return [
    `The school (${cancel.school_people} people) and ${cancel.educard_people} EduCard admins are emailed.`,
    cancel.open_shipments
      ? `${cancel.open_shipments} open shipment(s) are cancelled too.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const ORDER_CANCEL_PLACEHOLDER =
  "Why the order is cancelled (shared with the school)";

/**
 * A printed ID card detail as EduCard staff see it while checking cards: the photo
 * field (hasPhoto not null) only says whether one exists; anything empty is missing.
 */
export function cardFieldText(
  value: string,
  hasPhoto: boolean | null,
): { text: string; missing: boolean } {
  if (hasPhoto === null) {
    return value
      ? { text: value, missing: false }
      : { text: "Missing", missing: true };
  }
  return hasPhoto
    ? { text: "Photo uploaded", missing: false }
    : { text: "No photo", missing: true };
}
