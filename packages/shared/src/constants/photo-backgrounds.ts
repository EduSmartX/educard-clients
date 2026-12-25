/** ID card photo background colours by preference value; mirrors the backend's PhotoBackgrounds.HEX. */
export const PHOTO_BACKGROUND_HEX: Readonly<Record<string, string>> = {
  pure_white: "#FFFFFF",
  off_white: "#F5F7FA",
  light_blue: "#E3F2FD",
  navy_blue: "#0D2B52",
  cream: "#FFF9C4",
  light_green: "#E8F5E9",
  coral: "#FFEBEE",
};

export function isPhotoBackgroundPreference(key: string): boolean {
  return key.endsWith("_photo_background");
}
