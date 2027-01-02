/**
 * A product's picture. An ID card product shows its chosen design rendered for the
 * school (so changing the design changes the picture); anything else shows the
 * product photo, or a placeholder icon.
 */
import type { CatalogProduct } from '@educard/shared';
import { ImageOff } from 'lucide-react-native';
import {
  Image,
  StyleSheet,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

import { productImageUrl } from '../utils/store-format';

import { CardPreviewImage } from './CardPreviewImage';

export function ProductImage({
  product,
  size,
  imageStyle,
}: Readonly<{
  product: CatalogProduct;
  /** Longest side of the box the picture sits in. */
  size: number;
  imageStyle?: StyleProp<ImageStyle>;
}>) {
  if (product.card_preview_url) {
    return (
      <CardPreviewImage
        path={product.card_preview_url}
        orientation={product.card_orientation || 'landscape'}
        width={size}
        style={styles.card}
      />
    );
  }
  const uri = productImageUrl(product);
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={imageStyle ?? styles.fill}
        resizeMode="contain"
      />
    );
  }
  return <ImageOff size={Math.min(24, size / 3)} color="#9ca3af" />;
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  card: { borderRadius: 4 },
});
