/**
 * Product editor state and the multipart form the backend catalog service reads
 * (same field names as the catalog manager page, so one request saves everything).
 */
import { PRODUCT_KIND, type PlatformProductDetail } from '@educard/shared';

export const INPUT_TYPE_SELECT = 'select';

let draftKey = 0;
/** Stable React keys for rows that have no id yet. */
export const nextKey = () => `row-${++draftKey}`;

export interface OptionDraft {
  key: string;
  id: string;
  value: string;
  display_label: string;
  image_path: string;
  image_url: string;
  file: File | null;
}

export interface AttributeDraft {
  key: string;
  id: string;
  code: string;
  display_name: string;
  input_type: string;
  is_required: boolean;
  scope: string;
  options: OptionDraft[];
}

export interface SpecDraft {
  key: string;
  name: string;
  value: string;
}

export interface ProductDraft {
  category: string;
  display_name: string;
  description: string;
  kind: string;
  unit_label: string;
  default_price: string;
  is_available: boolean;
  display_order: number;
  specs: SpecDraft[];
  attributes: AttributeDraft[];
  /** Saved pictures to drop on save. */
  removeImages: string[];
  /** Saved picture to show first. */
  primaryImage: string;
  newImages: File[];
  /** ID card products: a new picture for the front / back of the card (replaces the saved one). */
  frontImage: File | null;
  backImage: File | null;
}

export const isIdCardKind = (kind: string) => kind === PRODUCT_KIND.ID_CARD;

/** The category decides the product type (ID Cards → ID card, everything else → standard). */
export const kindForCategory = (
  meta: { categories: { public_id: string; kind: string }[] },
  categoryId: string
): string =>
  meta.categories.find((category) => category.public_id === categoryId)?.kind ??
  PRODUCT_KIND.STANDARD;

export function emptyOption(): OptionDraft {
  return {
    key: nextKey(),
    id: '',
    value: '',
    display_label: '',
    image_path: '',
    image_url: '',
    file: null,
  };
}

export function emptyAttribute(scope: string): AttributeDraft {
  return {
    key: nextKey(),
    id: '',
    code: '',
    display_name: '',
    input_type: INPUT_TYPE_SELECT,
    is_required: true,
    scope,
    options: [emptyOption()],
  };
}

export function draftFromProduct(
  product: PlatformProductDetail | undefined,
  defaults: { category: string; kind: string }
): ProductDraft {
  if (!product) {
    return {
      category: defaults.category,
      display_name: '',
      description: '',
      kind: defaults.kind,
      unit_label: 'piece',
      default_price: '0.00',
      is_available: true,
      display_order: 0,
      specs: [],
      attributes: [],
      removeImages: [],
      primaryImage: '',
      newImages: [],
      frontImage: null,
      backImage: null,
    };
  }
  return {
    category: product.category,
    display_name: product.display_name,
    description: product.description,
    kind: product.kind,
    unit_label: product.unit_label,
    default_price: product.default_price,
    is_available: product.is_available,
    display_order: product.display_order,
    specs: product.specs.map((spec) => ({ key: nextKey(), name: spec.key, value: spec.value })),
    attributes: product.attributes.map((attribute) => ({
      key: nextKey(),
      id: attribute.id,
      code: attribute.code,
      display_name: attribute.display_name,
      input_type: attribute.input_type,
      is_required: attribute.is_required,
      scope: attribute.scope,
      options: attribute.options.map((option) => ({
        key: nextKey(),
        id: option.id,
        value: option.value,
        display_label: option.display_label,
        image_path: option.image_path,
        image_url: option.image_url ?? '',
        file: null,
      })),
    })),
    removeImages: [],
    primaryImage: product.images[0]?.id ?? '',
    newImages: [],
    frontImage: null,
    backImage: null,
  };
}

function appendAttribute(form: FormData, attribute: AttributeDraft, index: number) {
  const prefix = `attr-${index}-`;
  form.append(`${prefix}id`, attribute.id);
  form.append(`${prefix}code`, attribute.code.trim().toLowerCase());
  form.append(`${prefix}name`, attribute.display_name.trim());
  form.append(`${prefix}type`, attribute.input_type);
  form.append(`${prefix}scope`, attribute.scope);
  if (attribute.is_required) {
    form.append(`${prefix}required`, 'true');
  }
  if (attribute.input_type !== INPUT_TYPE_SELECT) {
    return;
  }
  attribute.options.forEach((option, optionIndex) => {
    const optionPrefix = `${prefix}opt-${optionIndex}-`;
    form.append(`${optionPrefix}id`, option.id);
    form.append(`${optionPrefix}value`, option.value.trim());
    form.append(`${optionPrefix}label`, option.display_label.trim());
    form.append(`${optionPrefix}imagepath`, option.image_path);
    if (option.file) {
      form.append(`${optionPrefix}image`, option.file);
    }
  });
}

export function productFormData(draft: ProductDraft): FormData {
  const form = new FormData();
  form.append('category', draft.category);
  form.append('display_name', draft.display_name.trim());
  form.append('description', draft.description.trim());
  form.append('unit_label', draft.unit_label.trim());
  form.append('default_price', draft.default_price || '0');
  form.append('display_order', String(draft.display_order || 0));
  if (draft.is_available) {
    form.append('is_available', 'true');
  }
  draft.newImages.forEach((file) => form.append('images', file));
  draft.removeImages.forEach((id) => form.append('remove_image', id));
  form.append('primary_image', draft.primaryImage);
  if (isIdCardKind(draft.kind)) {
    if (draft.frontImage) {
      form.append('front_image', draft.frontImage);
    }
    if (draft.backImage) {
      form.append('back_image', draft.backImage);
    }
  }
  draft.specs
    .filter((spec) => spec.name.trim())
    .forEach((spec) => {
      form.append('spec_key', spec.name.trim());
      form.append('spec_value', spec.value.trim());
    });
  draft.attributes.forEach((attribute, index) => appendAttribute(form, attribute, index));
  return form;
}

/** Quick checks before sending; the backend applies the full rules. */
export function productDraftErrors(draft: ProductDraft, saved?: PlatformProductDetail): string[] {
  const errors: string[] = [];
  if (isIdCardKind(draft.kind)) {
    const missing = [
      !draft.frontImage && !saved?.card_images?.front && 'front',
      !draft.backImage && !saved?.card_images?.back && 'back',
    ].filter(Boolean);
    if (missing.length) {
      errors.push(
        `ID card products need a front and a back picture (add the ${missing.join(' and ')}).`
      );
    }
  }
  if (!draft.display_name.trim()) {
    errors.push('Give the product a name.');
  }
  if (!draft.category) {
    errors.push('Choose a category.');
  }
  if (Number.isNaN(Number(draft.default_price)) || Number(draft.default_price) < 0) {
    errors.push('Price must be zero or more.');
  }
  return errors;
}
