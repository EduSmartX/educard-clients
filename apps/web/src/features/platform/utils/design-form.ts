/**
 * ID card design editor state and the multipart form the backend design service reads.
 * Details, HTML and background artwork are saved together in one request.
 */
import type { PlatformDesignDetail } from '@educard/shared';

export const CARD_SIDES = ['front', 'back'] as const;
export type CardSide = (typeof CARD_SIDES)[number];

export interface DesignDraft {
  name: string;
  description: string;
  orientation: string;
  is_active: boolean;
  display_order: number;
  product: string;
  organization_product: string;
  front_html: string;
  back_html: string;
  extra_css: string;
  front_layout: string;
  back_layout: string;
  removeFront: boolean;
  removeBack: boolean;
  frontFile: File | null;
  backFile: File | null;
}

export function draftFromDesign(design?: PlatformDesignDetail): DesignDraft {
  return {
    name: design?.name ?? '',
    description: design?.description ?? '',
    orientation: design?.orientation ?? 'landscape',
    is_active: design?.is_active ?? true,
    display_order: design?.display_order ?? 0,
    product: design?.product ?? '',
    organization_product: design?.organization_product ?? '',
    front_html: design?.front_html ?? '',
    back_html: design?.back_html ?? '',
    extra_css: design?.extra_css ?? '',
    front_layout: design?.front_layout ?? '[]',
    back_layout: design?.back_layout ?? '[]',
    removeFront: false,
    removeBack: false,
    frontFile: null,
    backFile: null,
  };
}

export function designFormData(draft: DesignDraft, extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  const text: Record<string, string> = {
    name: draft.name.trim(),
    description: draft.description.trim(),
    orientation: draft.orientation,
    display_order: String(draft.display_order || 0),
    product: draft.product,
    organization_product: draft.organization_product,
    front_html: draft.front_html,
    back_html: draft.back_html,
    extra_css: draft.extra_css,
    front_layout: draft.front_layout,
    back_layout: draft.back_layout,
    ...extra,
  };
  Object.entries(text).forEach(([key, value]) => form.append(key, value));
  if (draft.is_active) {
    form.append('is_active', 'true');
  }
  if (draft.removeFront) {
    form.append('remove_front', 'true');
  }
  if (draft.removeBack) {
    form.append('remove_back', 'true');
  }
  if (draft.frontFile) {
    form.append('front_image', draft.frontFile);
  }
  if (draft.backFile) {
    form.append('back_image', draft.backFile);
  }
  return form;
}
