/**
 * Shared Types - Store (catalog, cart, orders)
 */

import type { UploadFile } from "../api/platform";
import type { SignatureDraft } from "./signature";

export type StoreAttributeInputType = "select" | "text" | "number" | "list";

export type CartStatus = "active" | "ordered" | "abandoned";

export type OrderStatus =
  | "ordered"
  | "in_review"
  | "awaiting_approval"
  | "approved"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

/** A value the buyer may pick for a configurable attribute. */
export interface ProductAttributeOption {
  value: string;
  display_label: string;
  image_path: string;
  image_url: string;
}

/**
 * Who supplies an attribute's value: `organization` values are set once per school
 * (e.g. shirt colour) on the Store Setup page; `order` values are picked per cart line.
 */
export type ProductAttributeScope = "organization" | "order";

/** ID card and book set products resolve class-specific approved data at order time. */
export type ProductKind = "standard" | "id_card" | "book_set";

/** A configurable dimension of a product, e.g. size or colour. */
export interface ProductAttribute {
  code: string;
  display_name: string;
  input_type: StoreAttributeInputType;
  is_required: boolean;
  scope: ProductAttributeScope;
  options: ProductAttributeOption[];
}

/**
 * A catalog product as offered to one organization.
 * `default_image_path` ships with EduCard; `organization_image_path` is the school's
 * own upload. `image_path` is whichever applies.
 */
export interface CatalogProduct {
  public_id: string;
  name: string;
  description: string;
  category_code: string;
  category_name: string;
  unit_label: string;
  price: string;
  specifications: Record<string, string>;
  default_image_path: string;
  organization_image_path: string;
  image_path: string;
  image_url: string;
  uses_custom_image: boolean;
  kind: ProductKind;
  attributes: ProductAttribute[];
  /** The school's saved values for `organization`-scoped attributes. */
  organization_properties: Record<string, string>;
  /** Required school-level properties still unset; non-empty blocks ordering. */
  missing_properties: string[];
  setup_required: boolean;
  /** EduCard's master wording; `name` / `description` are the school's when customised. */
  master_name: string;
  master_description: string;
  custom_name: string;
  custom_description: string;
  /** The school's own notes for EduCard on this product; sent with every order line. */
  instructions: string;
  /** The school's own fields (name -> value); sent with every order line. */
  custom_fields: Record<string, string>;
  /** Every picture to show, the school's own first; EduCard's default when it has none. */
  images: string[];
  is_customized: boolean;
  /** Only published products can be ordered. */
  publish_status: PublishStatus;
  is_published: boolean;
  published_at: string | null;
  /** What still stops publishing (mandatory fields, approved design...); empty = ready. */
  publish_blockers: string[];
  /** ID cards: the classes this product's approved designs cover ("All classes" first). */
  card_classes: string[];
  /** ID cards: the main card rendered for the school (API path); "" when none. */
  card_preview_url?: string;
  /** ID cards: the main card's orientation; "" when none. */
  card_orientation?: CardOrientation | "";
}

/** Classes another live ID card design already covers (a 409 before replacing it). */
export interface IdCardCoverageConflict {
  product_public_id: string;
  product_name: string;
  design_name: string;
  classes: string[];
  /** Classes the product also prints for, which stop with it when it is unpublished. */
  other_classes: string[];
}

/** The classes an ID card product prints for: every class, or the chosen ones. */
export interface CardClassesPayload {
  for_all_classes: boolean;
  class_public_ids: string[];
  /** Confirms unpublishing another ID card product that covers some of these classes. */
  replace?: boolean;
}

export type PublishStatus = "draft" | "published";

/** The school's version of a product; `publish: true` also opens it for ordering. */
export interface ProductCustomizationPayload {
  name?: string;
  description?: string;
  properties?: Record<string, string>;
  instructions?: string;
  custom_fields?: Record<string, string>;
  publish?: boolean;
  /** Confirmed: take classes over from another live ID card design. */
  replace?: boolean;
}

export interface UpdateProductPropertiesPayload {
  properties: Record<string, string>;
}

export interface CatalogQueryParams {
  category?: string;
  page?: number;
  page_size?: number;
}

/** Buyer-defined features the catalog does not declare, keyed by feature name. */
export type CustomFeatures = Record<string, string>;

/** A server-resolved reference stored on a line, e.g. the class, template or book set. */
export interface ConfigurationSnapshot {
  public_id?: string;
  name: string;
  [key: string]: unknown;
}

/**
 * Selected values for one cart line, keyed by attribute code.
 * The reserved `custom` key holds buyer-defined features. When adding to the cart,
 * `class` / `book_set` are public IDs; the server replaces them with snapshots and
 * adds `template` and `organization_properties` itself.
 */
export type CartItemConfiguration = Record<
  string,
  | string
  | string[]
  | boolean
  | CustomFeatures
  | ConfigurationSnapshot
  | StudentSizeEntry[]
>;

export interface CartItem {
  public_id: string;
  product_public_id: string;
  product_name: string;
  image_path: string;
  /** The line's picture: its ID card template, else the school's product image. */
  image_url: string;
  quantity: number;
  unit_price: string;
  configuration: CartItemConfiguration;
  line_total: string;
}

export interface Cart {
  public_id: string;
  status: CartStatus;
  items: CartItem[];
  item_count: number;
  total_quantity: number;
  subtotal: string;
  /** Fingerprint of the cart's contents; sent back as `cart_revision` when ordering. */
  revision?: string;
}

export interface AddCartItemPayload {
  product_public_id: string;
  quantity?: number;
  configuration?: CartItemConfiguration;
  /** ID cards only: every student of each class, one cart line per class (all or none). */
  classes?: string[];
}

export interface UpdateCartItemPayload {
  quantity: number;
}

export interface OrderItem {
  /** EduCard's catalog product (public ID) this line was ordered from. */
  catalog_product_id: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  line_total: string;
  configuration: CartItemConfiguration;
  /** Non-ID-card lines: the school's frozen picture, else EduCard's; "" when none. */
  image_url?: string;
  /** ID card lines: the card rendered for the school (API path); "" otherwise. */
  card_preview_url?: string;
  card_orientation?: CardOrientation | "";
}

export interface Order {
  public_id: string;
  order_number: string;
  status: OrderStatus;
  status_label: string;
  /** Has ID cards, so it goes through the school's approval. */
  needs_approval: boolean;
  /** The school can still cancel it by itself (until it approves). */
  can_cancel: boolean;
  /** Who cancelled it, when and why; null unless cancelled. */
  cancellation: OrderCancellation | null;
  total_amount: string;
  notes: string;
  placed_at: string;
  placed_by_name: string | null;
  items: OrderItem[];
  shipments: ShipmentSummary[];
}

export interface OrderCancellation {
  by: string;
  at: string | null;
  reason: string;
}

export interface PlaceOrderPayload {
  notes?: string;
  /**
   * The cart `revision` the buyer reviewed. The server refuses the order if the cart
   * changed since, and a retry with the same revision returns the order already placed
   * (so retrying after a lost response never orders twice).
   */
  cart_revision?: string;
  /** Cart lines to order (public ids); left out = the whole cart. The rest stay in it. */
  item_ids?: string[];
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  /** Why the order is cancelled; included in the cancellation emails. */
  reason?: string;
}

/** Order list filters (all optional, combined). Web and app use the same names. */
export interface OrderQueryParams {
  /** One OrderStatus, or several comma-separated ("shipped,delivered"). */
  status?: string;
  /** Product ID(s), comma-separated; the values OrderFilterOptions.products lists. */
  product?: string;
  /** Placed on or after / on or before this date (YYYY-MM-DD). */
  placed_from?: string;
  placed_to?: string;
  /** Part of the order number. */
  search?: string;
  page?: number;
  page_size?: number;
}

export interface FilterOption {
  value: string;
  label: string;
}

/** GET /store/orders/filters/: what the order list can be filtered by. */
export interface OrderFilterOptions {
  statuses: FilterOption[];
  /** Products this school has ordered (including ones no longer in the store). */
  products: FilterOption[];
}

// Submissions EduCard approves: ID card templates and book sets

export type ApprovalStatus = "pending" | "approved" | "rejected" | "superseded";

export type SubmissionSource = "educard" | "organization";

interface ReviewedSubmission {
  public_id: string;
  name: string;
  /** The grade, e.g. "Class 10"; empty for a school-wide default template. */
  class_name: string;
  status: ApprovalStatus;
  source: SubmissionSource;
  review_notes: string;
  submitted_by_name: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export type CardOrientation = "landscape" | "portrait";

export type CardSide = "front" | "back";

/**
 * A render-ready ID card design. Preview URLs are API paths ("/api/store/...") that
 * return a PNG rendered exactly as the card prints; fetch them with auth.
 */
export interface IdCardDesign {
  public_id: string;
  name: string;
  description: string;
  orientation: CardOrientation;
  is_library: boolean;
  has_back: boolean;
  /** EduCard's ID card product this design is made for; empty = any ID card product. */
  product_name: string;
  front_preview_url: string;
  back_preview_url: string;
}

export interface IdCardTemplateDesign {
  public_id: string;
  name: string;
  orientation: CardOrientation;
  is_library: boolean;
  has_back: boolean;
}

export interface IdCardTemplate extends ReviewedSubmission {
  /** The school's ID card product this card is for; empty = any ID card product. */
  product_public_id: string;
  product_name: string;
  /** Approved, with a design, on a published product: what its classes print with. */
  is_live: boolean;
  /** For every class; otherwise for the grades in class_names (it overrides the
   * all-classes card for them). `class_name` is the label: "All classes" or the names. */
  for_all_classes: boolean;
  class_names: string[];
  /** The artwork the school picked or uploaded (front of the card). */
  image_url: string;
  /** The back of the card; empty on templates uploaded before both sides were required. */
  back_image_url: string;
  /** EduCard's print design; null until EduCard builds one from an upload. */
  design: IdCardTemplateDesign | null;
  can_preview: boolean;
  front_preview_url: string;
  back_preview_url: string;
}

/** One step of a design request's progress bar. */
export interface DesignRequestStep {
  code: string;
  label: string;
  done: boolean;
  current: boolean;
}

export interface DesignRequestEvent {
  action: string;
  action_label: string;
  stage: string;
  stage_label: string;
  at: string;
  by: string;
  by_educard: boolean;
  note: string;
}

/** A sample card: the design filled in with one of the school's students. */
export interface DesignRequestSample {
  public_id: string;
  name: string;
  class_name: string;
  /** API paths returning a PNG; fetch with auth. */
  front_preview_url: string;
  back_preview_url: string;
}

/** A school's own ID card artwork as lists show it (school app and console alike). */
export interface IdCardDesignRequest {
  public_id: string;
  name: string;
  stage: string;
  stage_label: string;
  steps: DesignRequestStep[];
  /** Not yet Ready: the school may still edit or withdraw it. */
  is_open: boolean;
  organization: { public_id: string; name: string };
  product_public_id: string;
  product_name: string;
  scope_label: string;
  for_all_classes: boolean;
  class_names: string[];
  front_image_url: string;
  back_image_url: string;
  has_notes: boolean;
  submitted_by_name: string;
  submitted_at: string;
  stage_changed_at: string;
  updated_at: string;
}

export interface IdCardDesignRequestDetail extends IdCardDesignRequest {
  notes: string;
  /** The school's class sections in the chosen grades (prefills the class picker). */
  class_public_ids: string[];
  design: {
    public_id: string;
    name: string;
    orientation: CardOrientation;
    has_back: boolean;
    /** Student details are placed on it, so sample cards can be made. */
    is_placed: boolean;
  } | null;
  samples: DesignRequestSample[];
  /** Newest first. */
  history: DesignRequestEvent[];
  latest_note: DesignRequestEvent | null;
  educard_actions: string[];
  school_actions: string[];
}

export interface DesignRequestPayload {
  name: string;
  notes?: string;
  /** For every class; otherwise for the classes in class_public_ids. */
  for_all_classes?: boolean;
  class_public_ids?: string[];
  product_public_id?: string;
}

export interface AdoptIdCardDesignPayload {
  design_public_id: string;
  /** The school's ID card product (catalog `public_id`) this card is for. */
  product_public_id?: string;
  /** One card for every class; otherwise for the classes in class_public_ids. */
  for_all_classes: boolean;
  class_public_ids?: string[];
  /** Confirmed: take classes over from another live ID card design. */
  replace?: boolean;
}

// Product looks: school-wide and per class (grade)

export interface ProductPhoto {
  public_id: string;
  caption: string;
  is_primary: boolean;
  class_name: string;
  image_url: string;
}

export interface ProductLookScope {
  properties: Record<string, string>;
  photos: ProductPhoto[];
}

export interface ProductClassLook extends ProductLookScope {
  class_master_id: number;
  class_name: string;
}

export interface ProductLooks {
  school: ProductLookScope;
  classes: ProductClassLook[];
}

export interface ClassLookPayload {
  /** Any section of the grade; the override applies to the whole grade. */
  class_public_id?: string;
  /** Several classes at once; each stands for its whole grade. */
  class_public_ids?: string[];
  /** Send {} to clear the class's overrides. */
  properties: Record<string, string>;
}

/** One student's own sizes on a per-student cart line. */
export interface StudentSizeEntry {
  student: string;
  name?: string;
  roll_number?: string;
  [attribute: string]: string | undefined;
}

export interface BookSetItem {
  title: string;
  subject: string;
  publisher: string;
  isbn: string;
  unit_price: string;
  quantity: number;
  line_total: string;
}

export interface BookSet extends ReviewedSubmission {
  price_override: string | null;
  items_total: string;
  price: string;
  items: BookSetItem[];
}

export interface BookSetItemInput {
  title: string;
  subject?: string;
  publisher?: string;
  isbn?: string;
  unit_price: string;
  quantity: number;
}

export interface BookSetPayload {
  name: string;
  class_public_id: string;
  price_override?: string | null;
  items: BookSetItemInput[];
}

export interface SubmissionQueryParams {
  status?: ApprovalStatus;
}

// Shipments and QR tracking

export type ShipmentStatus =
  | "packed"
  | "dispatched"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

/** A shipment as listed on its order. `qr_svg` is an inline SVG of `tracking_url`. */
export interface ShipmentSummary {
  shipment_number: string;
  status: ShipmentStatus;
  status_label: string;
  current_location: string;
  expected_delivery_date: string | null;
  delivered_at: string | null;
  carrier_name: string;
  tracking_token: string;
  tracking_url: string;
  qr_svg: string;
  /** The same QR as a PNG (download and print). */
  qr_png_url: string;
}

export interface ShipmentLineDetail {
  label: string;
  value: string;
}

export interface ShipmentLine {
  product_name: string;
  quantity: number;
  details: ShipmentLineDetail[];
}

export interface ShipmentEvent {
  status: ShipmentStatus;
  status_label: string;
  location: string;
  note: string;
  /** The expected delivery date set or changed with this update. */
  expected_delivery_date: string | null;
  occurred_at: string;
  recorded_by_name: string | null;
}

/** What a scanned shipment QR shows. Only school admins and EduCard staff can load it. */
export interface ShipmentTracking {
  shipment_number: string;
  organization_name: string;
  order_number: string;
  status: ShipmentStatus;
  status_label: string;
  current_location: string;
  expected_delivery_date: string | null;
  delivered_at: string | null;
  carrier_name: string;
  carrier_reference: string;
  items: ShipmentLine[];
  /** Newest first. */
  events: ShipmentEvent[];
  tracking_url: string;
  qr_svg: string;
  /** True for EduCard store admins and the staff assigned to this shipment. */
  can_update: boolean;
  next_statuses: { value: ShipmentStatus; label: string }[];
}

/**
 * What anyone with a shipment's QR link sees, no login (GET /store/shipments/<token>/):
 * where it goes and what is in it. Student counts only, never names.
 */
export interface PublicShipment {
  shipment_number: string;
  status: ShipmentStatus;
  status_label: string;
  order_number: string;
  school: { name: string; address: string; phone: string };
  /** Google Maps search for the school's address; empty without an address. */
  maps_url: string;
  lines: ShipmentLine[];
  units: number;
  packed_at: string;
  expected_delivery_date: string | null;
  current_location: string;
  carrier_name: string;
  carrier_reference: string;
  delivered_at: string | null;
  /** Newest first. */
  events: Omit<ShipmentEvent, "recorded_by_name">[];
  /** The web page the QR opens when the app is not installed. */
  public_url: string;
}

export interface ShipmentEventPayload {
  status: ShipmentStatus;
  location?: string;
  note?: string;
  expected_delivery_date?: string | null;
}

// ID card proofs: the designed cards the school approves before EduCard prints

export type ProofStatus =
  | "sent"
  | "changes_requested"
  | "approved"
  | "superseded";
export type ProofRole = "admin" | "class_teacher";
export type ProofDecisionValue = "approved" | "changes_requested";

export interface FlaggedStudent {
  student: string;
  note: string;
}

/** One required approver's answer (empty `decision` until they answer). */
export interface ProofDecisionRow {
  role: ProofRole;
  role_label: string;
  /** Name of the class teacher who has to approve; empty for the school admin. */
  required_person: string;
  decision: ProofDecisionValue | "";
  decided_by: string;
  decided_at: string | null;
  comment: string;
  flagged_students: FlaggedStudent[];
  /** Someone else's approval was enough, so this answer is no longer needed. */
  not_needed: boolean;
}

export interface IdCardProofSummary {
  public_id: string;
  order_number: string;
  product_name: string;
  class_name: string;
  student_count: number;
  version: number;
  status: ProofStatus;
  status_label: string;
  notes: string;
  sent_at: string;
  approved_at: string | null;
  decisions: ProofDecisionRow[];
  /** The caller's approver role for this proof. */
  my_role: ProofRole | "";
  /** Answers can be given or changed until printing starts (order processing or later). */
  can_decide: boolean;
  my_decision: ProofDecisionValue | "";
  /** "any": one approver is enough; "all": everyone listed must approve. */
  approval_rule: "any" | "all";
  approval_rule_text: string;
  order_status: OrderStatus;
  order_status_label: string;
}

export interface ProofStudent {
  public_id: string;
  name: string;
  roll_number: string;
  front_preview_url: string;
  /** Empty when the design has no back. */
  back_preview_url: string;
  /** Details the design prints that are empty for this student (the card prints without them). */
  missing_fields: { field: string; label: string }[];
}

export interface IdCardProofDetail extends IdCardProofSummary {
  orientation: CardOrientation;
  students: ProofStudent[];
  /** How many students' cards have missing details. */
  incomplete_count: number;
  /** The school's own details the design prints that are still empty. */
  school_missing_fields: { field: string; label: string }[];
}

/** One student EduCard asked the school to fix; `done` = every asked detail is filled now. */
export interface IdCardCorrectionStudent {
  public_id: string;
  name: string;
  roll_number: string;
  fields: { field: string; label: string; done: boolean }[];
  note: string;
  sent_at: string;
  done: boolean;
  /** App path of the ID Card Review page, opened on this student. */
  review_path: string;
}

/** What EduCard asked the school to fix on one order line, until it sends a new proof. */
export interface IdCardCorrectionLine {
  order_public_id: string;
  order_number: string;
  product_name: string;
  class_public_id: string;
  class_name: string;
  /** The school's own details (signatures, …) still empty, filled in once per product. */
  school_missing: string[];
  sent_at: string;
  /** Students with something still to fix. */
  open_count: number;
  students: IdCardCorrectionStudent[];
}

export interface ProofDecisionPayload {
  decision: ProofDecisionValue;
  comment?: string;
  flagged_students?: FlaggedStudent[];
}

/** Whether the school's ID cards can be previewed yet (GET /store/id-card-status/). */
export interface IdCardStatus {
  has_approved_design: boolean;
}

/** A student's card rendered from the school's approved design. */
export interface StudentCard {
  available: boolean;
  design_name?: string;
  orientation?: CardOrientation;
  front_preview_url?: string;
  back_preview_url?: string;
  required_fields?: string[];
  /** Details the design prints that are empty for this student (e.g. Photo, Blood group). */
  missing_fields?: { field: string; label: string }[];
}

// ── Extra ID card fields ──────────────────────────────────────────────────────

/** "organization": one value printed on every card; "student": a value per student. */
export type IdCardFieldLevel = "organization" | "student";
export type IdCardFieldType =
  | "text"
  | "number"
  | "date"
  | "choice"
  | "image"
  | "signature"
  | "qr"
  | "barcode";
/** "derived": EduCard makes the value from `derive_from` (e.g. "{verify_url}"). */
export type IdCardFieldSource = "school" | "derived";

/** A detail one design (template) prints beyond the standard student and school fields;
 * each design has its own fields. */
export interface IdCardFieldDefinition {
  public_id: string;
  key: string;
  label: string;
  level: IdCardFieldLevel;
  value_type: IdCardFieldType;
  source: IdCardFieldSource;
  derive_from: string;
  choices: string[];
  max_length: number | null;
  is_required: boolean;
  is_unique: boolean;
  help_text: string;
  display_order: number;
  is_active: boolean;
  /** The design the field belongs to. */
  design_public_id: string;
  design_name: string;
}

/** A field with its current value: the school's own, or one student's. */
export interface IdCardFieldValue extends IdCardFieldDefinition {
  text_value: string;
  /** Signed link to the uploaded picture; empty when there is none. */
  file_url: string;
}

/** One field's change: typed text and/or a picture (or clearing the picture). A
 * signature field takes a drawn or typed signature, or an uploaded picture. */
export interface IdCardValueEntry {
  text?: string;
  file?: UploadFile | null;
  signature?: SignatureDraft | null;
  clearFile?: boolean;
}

/** What a card's verification QR shows when scanned (public, no login). */
export interface IdCardVerification {
  valid: boolean;
  student_name: string;
  class_name: string;
  admission_number: string;
  photo_url: string;
  school_name: string;
  valid_till: string;
}
