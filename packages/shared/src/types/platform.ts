/**
 * EduCard platform console types (EduCard admins and agents).
 * Shapes match the backend `api/platform` serializers exactly.
 */

export type OrganizationApprovalStatus = "pending" | "approved" | "rejected";
export type EducardRole =
  | "educard_admin"
  | "educard_agent"
  | "educard_engineer";

/** An EduCard territory (district / mandal) from the territory master. */
export interface PlatformTerritory {
  public_id: string;
  name: string;
  code: string;
  district: string;
  state: string;
}

export interface PlatformStaffBrief {
  public_id: string;
  full_name: string;
  email: string;
  phone: string;
  employee_code: string;
  designation: string;
}

export interface PlatformOrganizationRow {
  public_id: string;
  /** School ID shown to the school and in emails (e.g. SCH000123); searchable. */
  school_code: string | null;
  name: string;
  organization_type: string;
  board_affiliation: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  approval_status: OrganizationApprovalStatus;
  is_active: boolean;
  /** Set by EduCard; agents use the same territory master. */
  territory: PlatformTerritory | null;
  approx_student_count: number | null;
  student_count: number;
  teacher_count: number;
  open_feedback_count: number;
  principal_name: string;
  assigned_agent: PlatformStaffBrief | null;
  created_at: string;
}

export interface PlatformAddress {
  street_address: string;
  address_line_2: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
}

export interface PlatformPrincipal {
  public_id: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  designation: string;
  is_email_verified: boolean;
  is_mobile_verified: boolean;
  last_login: string | null;
}

/** One sign-in that issued tokens (the newest first on a school admin's page). */
export interface PlatformLoginEvent {
  created_at: string;
  method: string;
  method_label: string;
  client: string;
  client_label: string;
  device: string;
  /** EduCard admins only. */
  ip_address?: string | null;
}

/** A school admin on the console: profile, account state and (detail) recent sign-ins. */
export interface PlatformSchoolAdmin {
  public_id: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  designation: string;
  photo_url: string | null;
  organization: {
    public_id: string;
    name: string;
    school_code: string;
    approval_status: OrganizationApprovalStatus;
    is_active: boolean;
    city: string;
    state: string;
  };
  is_principal: boolean;
  is_active: boolean;
  is_email_verified: boolean;
  is_mobile_verified: boolean;
  /** False until they set a password from the approval email's link. */
  password_set: boolean;
  /** Approved and waiting for them to set a password: the link can be sent again. */
  invite_pending: boolean;
  force_password_reset: boolean;
  last_login: string | null;
  login_count: number;
  password_changed_at: string | null;
  sessions_revoked_at: string | null;
  joined_at: string;
  recent_logins?: PlatformLoginEvent[];
}

export interface PlatformOrganizationOverview {
  students: {
    added: number;
    expected: number | null;
    fill_percent: number | null;
    with_class: number;
  };
  teachers: number;
  classes: number;
  class_levels: number;
  subjects: number;
  orders: { total: number; open: number; spend: string };
  feedback: { total: number; open: number; complaints_open: number };
  last_activity_at: string | null;
}

export interface PlatformOrganizationDetail extends PlatformOrganizationRow {
  website_url: string;
  legal_entity: string;
  registration_number: string;
  corporate_identification_number: string;
  tax_id: string;
  address: PlatformAddress | null;
  principal: PlatformPrincipal | null;
  approval_reason: string;
  approved_at: string | null;
  approved_by_name: string;
  rejection_reason: string;
  rejected_at: string | null;
  rejected_by_name: string;
  overview: PlatformOrganizationOverview;
}

export interface PlatformLocation {
  state: string;
  cities: string[];
}

export interface PlatformDashboard {
  organizations: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    new_this_month: number;
    without_agent: number;
    /** Territories holding at least one approved school. */
    territories: number;
  };
  students: { added: number; expected: number };
  teachers: number;
  orders: { total: number; open: number; by_status: Record<string, number> };
  feedback: { open: number; complaints_open: number };
  registrations_trend: { month: string; count: number }[];
  top_locations: { address__state: string; total: number }[];
}

// School data an agent can browse (contact details masked by the API) ----------

/** A teacher in the list (active teachers only). */
export interface PlatformTeacher {
  public_id: string;
  full_name: string;
  employee_id: string;
  designation: string;
}

/** One teacher's profile; email and phone arrive masked. */
export interface PlatformTeacherDetail extends PlatformTeacher {
  highest_qualification: string;
  specialization: string;
  experience_years: number | null;
  joining_date: string | null;
  gender: string;
  email: string;
  phone: string;
  subjects: string[];
}

export interface PlatformClass {
  public_id: string;
  class_level: string;
  name: string;
  display_name: string;
  class_teacher_name: string;
  capacity: number;
  room_number: string;
  student_count: number;
  subject_count: number;
}

export interface PlatformSubject {
  public_id: string;
  name: string;
  code: string;
  category: string;
  class_public_id: string;
  class_name: string;
  teacher_name: string;
  subject_type: string;
  subject_type_display: string;
}

/** A student in the list (active students only). */
export interface PlatformStudent {
  public_id: string;
  full_name: string;
  roll_number: string;
  admission_number: string | null;
  class_name: string;
}

/** One student's profile; guardian phone and email arrive masked. */
export interface PlatformStudentDetail extends PlatformStudent {
  gender: string;
  admission_date: string | null;
  guardian_name: string;
  guardian_relationship: string;
  guardian_phone: string;
  guardian_email: string;
}

// EduCard staff ------------------------------------------------------------------

export interface EducardStaff {
  public_id: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  role: EducardRole;
  role_label: string;
  is_active: boolean;
  /** Deleted (restorable by an admin); listed only under the Deleted filter. */
  is_deleted: boolean;
  deleted_at: string | null;
  is_email_verified: boolean;
  /** Still waiting for them to set a password from the welcome email. */
  invite_pending: boolean;
  photo_url: string | null;
  is_superuser: boolean;
  last_login: string | null;
  created_at: string;
  profile: {
    employee_code: string;
    designation: { public_id: string; name: string; code: string } | null;
    /** Territories the person covers (an agent can cover several). */
    territories: PlatformTerritory[];
    joining_date: string | null;
    notes: string;
  } | null;
  /** Same supervisor hierarchy as schools: the supervisor sees this person's schools. */
  supervisor: { public_id: string; full_name: string } | null;
  assigned_organization_count: number;
  /** Active staff reporting directly to this person. */
  direct_report_count: number;
}

export interface EducardStaffPayload {
  /** Blank on create: the server assigns the next code (EC00001...). */
  employee_code?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  gender?: string;
  role: EducardRole;
  designation?: string | null;
  /** Territory public ids. */
  territories?: string[];
  /** Supervisor's public id. */
  supervisor?: string | null;
  joining_date?: string | null;
  notes?: string;
}

// Master tables ------------------------------------------------------------------

export type MasterFieldType =
  | "text"
  | "textarea"
  | "number"
  | "decimal"
  | "boolean"
  | "choice"
  | "state"
  | "district";

export interface MasterFieldSchema {
  name: string;
  label: string;
  type: MasterFieldType;
  required: boolean;
  immutable: boolean;
  read_only: boolean;
  choices: { value: string; label: string }[];
  /** For a district: the state field whose districts it lists. */
  depends_on: string | null;
}

export interface MasterTableSchema {
  key: string;
  label: string;
  /** One record ("Territory"), for titles such as "Add territory". */
  item_label: string;
  description: string;
  group: string;
  allow_create: boolean;
  allow_delete: boolean;
  fields: MasterFieldSchema[];
  list_columns: string[];
  /** Choice fields the list can be filtered by (sent as `?<field>=<value>`). */
  filter_fields: string[];
  /** A filter field the records can also be shown grouped by. */
  group_by: string | null;
  /** Decimal fields the form can fill from a Google geocode of the record's place. */
  geo_point: { latitude: string; longitude: string } | null;
  counts: { total: number; active: number; archived: number };
  /** Where a record is in use ("Assigned classes" counted in "classes"), if tracked. */
  usage: { label: string; unit: string } | null;
}

export type MasterRecordValue = string | number | boolean | null;

export interface MasterRecord {
  public_id: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  /** With `usage`: live records using this one, and the schools they belong to. */
  usage_count?: number;
  usage_schools?: number;
  [field: string]: MasterRecordValue | undefined;
}

// Complaints & feedback ------------------------------------------------------------

export interface PlatformFeedbackAttachment {
  public_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  file_size_display: string;
}

export interface PlatformFeedback {
  public_id: string;
  ticket_number: string;
  organization_public_id: string;
  organization_name: string;
  organization_city: string;
  organization_state: string;
  user_public_id: string;
  user_name: string;
  user_role: string;
  user_role_display: string;
  user_email: string;
  user_phone: string;
  feedback_type: string;
  feedback_type_display: string;
  module: string;
  module_display: string;
  subject: string;
  description: string;
  status: string;
  status_display: string;
  admin_remarks: string;
  resolved_at: string | null;
  resolved_by_name: string;
  attachments: PlatformFeedbackAttachment[];
  /** Linked GitHub issue or pull request ('' when none). */
  github_issue_url: string;
  github_issue_number: number | null;
  created_at: string;
  /** The engineer fixing it, or the agent explaining the process; null = unassigned. */
  assigned_to: PlatformTicketAssignee | null;
  assigned_at: string | null;
  assigned_by_name: string;
  /** The agent who looks after the school (copied on its ticket emails). */
  organization_agent: PlatformTicketAssignee | null;
}

/** An EduCard engineer or agent a ticket can be assigned to. */
export interface PlatformTicketAssignee {
  public_id: string;
  full_name: string;
  email: string;
  role: EducardRole;
  role_display: string;
  designation: string;
}

export interface PlatformFeedbackSummary {
  total: number;
  by_status: Record<string, number>;
  by_type: Record<string, number>;
  by_module: Record<string, number>;
}

/** pending = waiting for a decision; approved = on the public pages; hidden = taken off. */
export type PlatformReviewStatus = "pending" | "approved" | "hidden";

/** A school user's star rating and written review, and where it is in moderation. */
export interface PlatformReview {
  public_id: string;
  organization_name: string;
  user_name: string;
  user_role: string;
  rating: number;
  /** '' for a rating without text, which cannot be approved. */
  review: string;
  status: PlatformReviewStatus;
  moderated_by_name: string | null;
  moderated_at: string | null;
  created_at: string;
}

export interface PlatformReviewSummary {
  average: number | null;
  total: number;
  distribution: Record<string, number>;
  status_counts: Record<PlatformReviewStatus, number>;
}

// Background task records ----------------------------------------------------------

export type BackgroundTaskStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "lost";

/** One background task (email, SMS, receipt, export) and where it got to. */
export interface PlatformBackgroundTask {
  public_id: string;
  task_name: string;
  backend: string;
  status: BackgroundTaskStatus;
  /** Its arguments are plain IDs, so a send that never started is sent again. */
  retryable: boolean;
  attempts: number;
  last_error: string;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface PlatformBackgroundTaskSummary {
  days: number;
  counts: Record<BackgroundTaskStatus, number>;
}

// Store: catalog -------------------------------------------------------------------

export interface PlatformChoice {
  value: string;
  label: string;
}

type Choice = PlatformChoice;

export interface PlatformCatalogMeta {
  /** `kind` is the product type every product in the category gets (set by the server). */
  categories: {
    public_id: string;
    code: string;
    display_name: string;
    kind: string;
  }[];
  kinds: Choice[];
  input_types: Choice[];
  scopes: Choice[];
  max_images: number;
  orientations: Choice[];
  card_fields: Choice[];
  school_fields: string[];
  id_card_products: PlatformIdCardProduct[];
}

/** An ID card product as the design editor sees it: its art and its design. */
export interface PlatformIdCardProduct {
  public_id: string;
  display_name: string;
  front_url: string;
  back_url: string;
  /** The library design already made for it, if any. One per product. */
  design: PlatformDesignRef | null;
}

export interface PlatformDesignRef {
  public_id: string;
  name: string;
}

export type PlatformCardSide = "front" | "back";

export type PlatformCardImages = Record<
  PlatformCardSide,
  { id: string; url: string } | null
>;

export interface PlatformCategory {
  id: string;
  code: string;
  display_name: string;
  description: string;
  display_order: number;
  product_count: number;
}

/** The school a product belongs to alone (its own ID card); null = every school's. */
export type PlatformProductOwner = { public_id: string; name: string } | null;

export interface PlatformProductRow {
  public_id: string;
  display_name: string;
  owner: PlatformProductOwner;
  category: { public_id: string; display_name: string };
  kind: string;
  kind_label: string;
  default_price: string;
  unit_label: string;
  is_available: boolean;
  display_order: number;
  image_url: string;
  /** Every picture, first one leading. */
  image_urls: string[];
  published_schools: number;
  /** ID card products only: the library design (a school's own product: the school's
   * design), or null when it has none yet. */
  design: PlatformDesignRef | null;
}

export interface PlatformProductOption {
  id: string;
  value: string;
  display_label: string;
  image_path: string;
  image_url?: string;
}

export interface PlatformProductAttribute {
  id: string;
  code: string;
  display_name: string;
  input_type: string;
  is_required: boolean;
  scope: string;
  options: PlatformProductOption[];
}

export interface PlatformProductDetail {
  id: string;
  category: string;
  display_name: string;
  description: string;
  kind: string;
  unit_label: string;
  default_price: string;
  is_available: boolean;
  display_order: number;
  images: { id: string; path: string; url: string }[];
  /** ID card products: the picture used as each side of the card. */
  card_images: PlatformCardImages;
  specs: { key: string; value: string }[];
  attributes: PlatformProductAttribute[];
  owner: PlatformProductOwner;
}

export interface PlatformDesignRow {
  public_id: string;
  name: string;
  description: string;
  orientation: string;
  is_active: boolean;
  display_order: number;
  owner: string;
  product: string;
  front_image_url: string;
  updated_at: string;
}

export interface PlatformDesignDetail {
  id: string;
  name: string;
  description: string;
  orientation: string;
  is_active: boolean;
  display_order: number;
  front_image_path: string;
  back_image_path: string;
  front_layout: string;
  back_layout: string;
  front_html: string;
  back_html: string;
  extra_css: string;
  /** The school whose own design this is; "" for an EduCard library design. */
  owner: string;
  /** That school's public_id (its extra card fields are set up on the design page). */
  owner_id: string;
  product: string;
  product_name: string;
  front_url: string;
  back_url: string;
  /** The school's own artwork from its design request (else the design's), to compare. */
  original_front_url: string;
  original_back_url: string;
  original_from_request: boolean;
}

// Store: order desk ------------------------------------------------------------------

export interface PlatformProofCount {
  label: string;
  style: string;
  count: number;
}

export interface PlatformOrderRow {
  public_id: string;
  order_number: string;
  organization: { public_id: string; name: string };
  placed_by: string;
  placed_at: string;
  status: string;
  status_label: string;
  status_pill: string;
  total_amount: string;
  line_count: number;
  proofs: PlatformProofCount[];
}

export interface PlatformStatusTab {
  value: string;
  label: string;
  count: number;
}

export interface PlatformLineCounts {
  students: number;
  missing: number;
  drafts: number;
  waiting: number;
  attention: number;
}

export interface PlatformOrderLine {
  id: number;
  product_name: string;
  /** EduCard's catalog product (public ID) this line was ordered from. */
  catalog_product_id: string;
  quantity: number;
  unit_price: string;
  line_total: string;
  class_name: string;
  class_teacher: string;
  audience: string;
  students: { name: string; roll_number: string; extra: string }[];
  has_sizes: boolean;
  design: string;
  book_set: string;
  is_card: boolean;
  card: {
    proof_version: number | null;
    proof_label: string;
    proof_style: string;
    counts: PlatformLineCounts | null;
    next_step: string;
  } | null;
  has_packing_list: boolean;
  /** The school's own picture of the product (not ID cards), frozen when it ordered. */
  school_image: { url: string; source: string; label: string } | null;
  /** The school's choices and notes on the line: colour, size, instructions, own fields. */
  school_details: { label: string; value: string }[];
}

export interface PlatformShipment {
  public_id: string;
  shipment_number: string;
  status: string;
  status_label: string;
  pill: string;
  units: number;
  current_location: string;
  expected_delivery_date: string | null;
  carrier_name: string;
  carrier_reference: string;
  delivered_at: string | null;
  created_at: string;
  qr_svg: string;
  tracking_url: string;
  next_statuses: Choice[];
}

export interface PlatformOrderDetail extends Omit<
  PlatformOrderRow,
  "organization"
> {
  notes: string;
  organization: {
    public_id: string;
    name: string;
    phone: string;
    email: string;
    address: string;
  };
  steps: {
    status: string;
    label: string;
    state: "done" | "current" | "todo";
  }[];
  with_approval: boolean;
  lines: PlatformOrderLine[];
  /** ID card proofs can be sent (again) until printing starts. */
  proof_open: boolean;
  unsent_proofs: number;
  status_actions: Choice[];
  cancel: {
    allowed: boolean;
    after_approval: boolean;
    open_shipments: number;
    school_people: number;
    teachers: number;
    educard_people: number;
  };
  cancellation: { by: string; at: string | null; reason: string } | null;
  shipments: PlatformShipment[];
  can_ship: boolean;
  ship_hint: string;
  qr_public: boolean;
}

export interface PlatformProof {
  version: number;
  status: string;
  status_label: string;
  notes: string;
  sent_at: string | null;
  approved_at: string | null;
}

export interface PlatformLineStudent {
  public_id: string;
  name: string;
  roll_number: string;
  state: string;
  state_label: string;
  state_style: string;
  needs_attention: boolean;
  missing: string[];
}

export interface PlatformLineDetail {
  order: {
    public_id: string;
    order_number: string;
    status: string;
    status_label: string;
    organization_name: string;
  };
  item_id: number;
  class_name: string;
  class_teacher: string;
  design: string;
  orientation: string;
  has_back: boolean;
  cancelled: boolean;
  is_open: boolean;
  steps: { key: string; label: string; badge: string; badge_style: string }[];
  counts: PlatformLineCounts;
  /** The school's own details (signatures, …) the design prints that are still empty. */
  school_missing: string[];
  proof: PlatformProof | null;
  students: PlatformLineStudent[];
  approval: {
    decisions: {
      role: string;
      role_label: string;
      required_person: string;
      decision: string;
      decided_by: string;
      decided_at: string | null;
      comment: string;
      not_needed: boolean;
      flagged: { name: string; note: string }[];
    }[];
    history: PlatformProof[];
    approval_rule: string;
    can_remind: boolean;
    last_reminder: { at: string; by: string } | null;
    send_label: string;
    approvers: string[];
  };
  print: {
    approved: boolean;
    profiles: { id: number; name: string; dpi: number }[];
    formats: Choice[];
    can_start_processing: boolean;
  };
}

export interface PlatformLineStudentDetail extends PlatformLineStudent {
  fields: {
    field: string;
    label: string;
    value: string;
    has_photo: boolean | null;
    missing: boolean;
    checked: boolean;
  }[];
  note: string;
  sides: string[];
  version: string | number;
  to_fix: string[];
  review_url: string;
}

export interface PlatformShipmentLabel extends PlatformShipment {
  order_number: string;
  organization: { name: string; phone: string; address: string };
  items: {
    product_name: string;
    quantity: number;
    details: { label: string; value: string }[];
  }[];
  qr_public: boolean;
}
