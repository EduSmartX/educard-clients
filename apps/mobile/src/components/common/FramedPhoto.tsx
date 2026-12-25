/**
 * A picked photo with its ID card crop, and a view that shows just the cropped part
 * (scaled to cover the given box), so the preview matches what the server will keep.
 */

import type { PhotoCrop } from '@educard/shared';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface FramedPhoto {
  uri: string;
  /** The photo's size in pixels, as the device shows it. */
  width: number;
  height: number;
  crop: PhotoCrop;
}

export function FramedPhotoView({
  photo,
  width,
  height,
  style,
}: Readonly<{
  photo: FramedPhoto;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
}>) {
  const { crop } = photo;
  const scale = Math.max(
    width / (crop.width * photo.width),
    height / (crop.height * photo.height),
  );
  const shownWidth = photo.width * scale;
  const shownHeight = photo.height * scale;
  const left = -crop.x * shownWidth - (crop.width * shownWidth - width) / 2;
  const top = -crop.y * shownHeight - (crop.height * shownHeight - height) / 2;

  return (
    <View style={[styles.box, { width, height }, style]}>
      <Image
        source={{ uri: photo.uri }}
        style={[
          styles.photo,
          { left, top, width: shownWidth, height: shownHeight },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  photo: { position: 'absolute' },
});
