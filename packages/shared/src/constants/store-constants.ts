/**
 * Store constants shared by web and mobile.
 */

/**
 * An order's journey (before it is placed, the cart is the draft):
 * ordered -> in_review -> awaiting_approval -> approved -> processing -> shipped -> delivered.
 * Only ID card orders need approval; others skip those two steps. Mirrors the server.
 */
export const ORDER_STATUS = {
  ORDERED: "ordered",
  IN_REVIEW: "in_review",
  AWAITING_APPROVAL: "awaiting_approval",
  APPROVED: "approved",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  ordered: "Ordered",
  in_review: "In review",
  awaiting_approval: "Waiting for approval",
  approved: "Approved",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** What each step means, for the school. */
export const ORDER_STATUS_HINTS: Record<string, string> = {
  ordered: "Your order has reached EduCard.",
  in_review: "EduCard is reviewing your order and preparing the ID cards.",
  awaiting_approval:
    "The ID cards are ready. The school admin and class teacher need to approve them.",
  approved: "You approved the ID cards. EduCard will start printing.",
  processing: "EduCard is printing / making your order.",
  shipped: "Your order is on its way.",
  delivered: "Your order has been delivered.",
  cancelled: "This order was cancelled.",
};

/** The steps shown in the order's progress bar. */
export function orderSteps(needsApproval: boolean): string[] {
  return [
    ORDER_STATUS.ORDERED,
    ORDER_STATUS.IN_REVIEW,
    ...(needsApproval
      ? [ORDER_STATUS.AWAITING_APPROVAL, ORDER_STATUS.APPROVED]
      : []),
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.DELIVERED,
  ];
}

/**
 * A school may cancel its own order until it has approved it (ordered, in review,
 * waiting for approval). After that it calls EduCard, who can cancel until it ships.
 * The order's `can_cancel` flag from the server is the source of truth.
 */
export const ORGANIZATION_CANCELLABLE_ORDER_STATUSES: readonly string[] = [
  "ordered",
  "in_review",
  "awaiting_approval",
];

export const TERMINAL_ORDER_STATUSES = ["delivered", "cancelled"] as const;

export const PRODUCT_KIND = {
  STANDARD: "standard",
  ID_CARD: "id_card",
  BOOK_SET: "book_set",
} as const;

export const PRODUCT_ATTRIBUTE_SCOPE = {
  ORGANIZATION: "organization",
  ORDER: "order",
} as const;

/** Reserved cart-line keys; mirrors the server's ConfigKey. */
export const STORE_CONFIG_KEY = {
  CLASS: "class",
  TEMPLATE: "template",
  BOOK_SET: "book_set",
  ORGANIZATION_PROPERTIES: "organization_properties",
  /** ID cards: the chosen students' public IDs (one card each). */
  STUDENT_IDS: "student_ids",
  /** Uniform-style per-student lines: [{ student, size, ... }]. */
  STUDENTS: "students",
  /** ID cards: true = every current student of the chosen class (no IDs needed). */
  ALL_STUDENTS: "all_students",
  /** The school's own notes and fields for the product, frozen on the order line. */
  SCHOOL_NOTES: "school_notes",
  /** The school's own picture of the product, frozen on the order line. */
  SCHOOL_IMAGE: "school_image",
} as const;

/**
 * Line keys the store UI fills itself (class, students, book set). The catalog may
 * still declare them as attributes for validation, but they are never shown as
 * free-text fields.
 */
export const STORE_UI_MANAGED_KEYS: readonly string[] = [
  STORE_CONFIG_KEY.CLASS,
  STORE_CONFIG_KEY.BOOK_SET,
  STORE_CONFIG_KEY.STUDENT_IDS,
  STORE_CONFIG_KEY.STUDENTS,
  STORE_CONFIG_KEY.ALL_STUDENTS,
];

/** Strip the "/api" prefix from server-returned paths so apiClient can call them. */
export function apiRelativePath(path: string): string {
  return path.replace(/^\/api(?=\/)/, "");
}

export const PUBLISH_STATUS = {
  DRAFT: "draft",
  PUBLISHED: "published",
} as const;

export const APPROVAL_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  SUPERSEDED: "superseded",
} as const;

export const APPROVAL_STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting EduCard approval",
  approved: "Approved",
  rejected: "Rejected",
  superseded: "Replaced",
};

/** The school may edit or withdraw a submission only in these states. */
export const EDITABLE_APPROVAL_STATUSES: readonly string[] = [
  "pending",
  "rejected",
];

/** Where a school's own ID card artwork is on its way to a design it can order with. */
export const DESIGN_REQUEST_STAGE = {
  SUBMITTED: "submitted",
  ACCEPTED: "accepted",
  IN_DESIGN: "in_design",
  SCHOOL_REVIEW: "school_review",
  CHANGES_REQUESTED: "changes_requested",
  READY: "ready",
  REJECTED: "rejected",
} as const;

export type DesignRequestStage =
  (typeof DESIGN_REQUEST_STAGE)[keyof typeof DESIGN_REQUEST_STAGE];

/** The school's wording; the console uses DESIGN_REQUEST_CONSOLE_LABELS. */
export const DESIGN_REQUEST_STAGE_LABELS: Record<string, string> = {
  submitted: "Submitted",
  accepted: "Accepted",
  in_design: "In design",
  school_review: "Your review",
  changes_requested: "Changes requested",
  ready: "Ready to order",
  rejected: "Needs new artwork",
};

export const DESIGN_REQUEST_CONSOLE_LABELS: Record<string, string> = {
  submitted: "Submitted",
  accepted: "Accepted",
  in_design: "In design",
  school_review: "School review",
  changes_requested: "Changes requested",
  ready: "Ready",
  rejected: "Rejected",
};

/** Badge colour family per stage, for both apps. */
export const DESIGN_REQUEST_STAGE_TONE: Record<
  string,
  "info" | "warning" | "success" | "danger" | "neutral"
> = {
  submitted: "neutral",
  accepted: "info",
  in_design: "info",
  school_review: "warning",
  changes_requested: "warning",
  ready: "success",
  rejected: "danger",
};

/** EduCard's moves in the console; the backend lists the ones open now. */
export const DESIGN_REQUEST_EDUCARD_ACTION = {
  ACCEPT: "accept",
  REJECT: "reject",
  START_DESIGN: "start_design",
  SEND_FOR_REVIEW: "send_for_review",
} as const;

export type DesignRequestEducardAction =
  (typeof DESIGN_REQUEST_EDUCARD_ACTION)[keyof typeof DESIGN_REQUEST_EDUCARD_ACTION];

export const DESIGN_REQUEST_EDUCARD_ACTION_LABELS: Record<string, string> = {
  accept: "Accept request",
  reject: "Reject",
  start_design: "Start design",
  send_for_review: "Send to school for review",
};

export const DESIGN_NOTES_MAX_LENGTH = 2000;
export const DESIGN_REQUEST_NOTE_MAX_LENGTH = 1000;

export const SHIPMENT_STATUS = {
  PACKED: "packed",
  DISPATCHED: "dispatched",
  IN_TRANSIT: "in_transit",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  packed: "Packed",
  dispatched: "Dispatched",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The happy path, used to draw the progress tracker. */
export const SHIPMENT_PROGRESS_STEPS = [
  "packed",
  "dispatched",
  "in_transit",
  "out_for_delivery",
  "delivered",
] as const;

/** Checkpoints on these legs must say where the parcel is; mirrors the server. */
export const SHIPMENT_LOCATION_REQUIRED_STATUSES: readonly string[] = [
  "in_transit",
  "out_for_delivery",
];

/** A location is needed on those legs and on a checkpoint (the current status again,
 * e.g. In transit at Chittoor, then Madanapalli); mirrors the server. */
export function shipmentNeedsLocation(
  status: string | null | undefined,
  currentStatus: string,
): boolean {
  return (
    Boolean(status) &&
    (status === currentStatus ||
      SHIPMENT_LOCATION_REQUIRED_STATUSES.includes(status as string))
  );
}

/** Bounds on a requested book set; mirrors the server's StoreLimits. */
export const BOOK_SET_LIMITS = {
  MAX_ITEMS: 100,
  MAX_QUANTITY: 50,
} as const;

export const PRODUCT_ATTRIBUTE_INPUT_TYPE = {
  SELECT: "select",
  TEXT: "text",
  NUMBER: "number",
  LIST: "list",
} as const;

export const STORE_CURRENCY = "INR";

/** Reserved configuration key for buyer-defined features; mirrors the server. */
export const CUSTOM_FEATURES_KEY = "custom";

/** Cart badge stops counting past this. */
export const CART_BADGE_MAX = 99;
