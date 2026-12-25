/**
 * ID card photo crop: the part of a photo to keep, as fractions (0–1) of its width and
 * height. The server crops to it, checks the face and puts the school's background
 * colour behind the person.
 */
export interface PhotoCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** ID card photo frame, width : height (35 x 45 mm passport size). */
export const ID_PHOTO_ASPECT = 7 / 9;

/** Smallest crop, in photo pixels, that prints sharply (the server's ID_PHOTO_MIN_WIDTH). */
export const ID_PHOTO_MIN_CROP_PX = 400;

/** The smallest crop the apps allow: a few pixels spare, so rounding never lands under. */
export const ID_PHOTO_SAFE_CROP_PX = ID_PHOTO_MIN_CROP_PX + 8;

/**
 * How far the crop frame may zoom in: until the cropped part would be narrower than
 * ID_PHOTO_SAFE_CROP_PX (`cropWidthAtZoom1` is its width in photo pixels at zoom 1).
 */
export function maxPhotoZoom(cropWidthAtZoom1: number, limit = 4): number {
  return Math.min(limit, Math.max(1, cropWidthAtZoom1 / ID_PHOTO_SAFE_CROP_PX));
}

/** The whole photo: sent when the app has already cropped it. */
export const FULL_PHOTO_CROP: PhotoCrop = { x: 0, y: 0, width: 1, height: 1 };

export function appendPhotoCrop(form: FormData, crop: PhotoCrop): void {
  form.append("crop_x", String(crop.x));
  form.append("crop_y", String(crop.y));
  form.append("crop_width", String(crop.width));
  form.append("crop_height", String(crop.height));
}

/** The crop the server suggests (from validate-photo), or null when it sent none. */
export function parsePhotoCrop(value: unknown): PhotoCrop | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const { x, y, width, height } = value as Record<string, unknown>;
  const parts = [x, y, width, height];
  if (
    !parts.every((part) => typeof part === "number" && Number.isFinite(part))
  ) {
    return null;
  }
  return { x, y, width, height } as PhotoCrop;
}
