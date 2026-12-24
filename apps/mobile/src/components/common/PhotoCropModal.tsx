/**
 * PhotoCropModal - the ID card crop frame (7:9, passport size) over a picked photo. Drag
 * and pinch (or use - / +) to fit the face, and drag the frame's corner to resize it; it
 * starts on the server's frame around the face when there is one. "Use photo" returns the
 * crop as fractions of the photo.
 */

import {
  ID_PHOTO_ASPECT,
  ID_PHOTO_SAFE_CROP_PX,
  maxPhotoZoom,
  type PhotoCrop,
} from '@educard/shared';
import { AlertTriangle, Minus, Plus } from 'lucide-react-native';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;
const PRIMARY = '#7c3aed';
// The frame never gets smaller than this on screen, so it stays easy to grab.
const MIN_FRAME_PX = 64;
// The dimmed surround is the frame's own border, wide enough to cover the stage.
const SHADE_WIDTH = 1000;
const HANDLE_SIZE = 28;

export interface PhotoCropRequest {
  uri: string;
  width: number;
  height: number;
  /** The server's frame around the face, or null to start centred. */
  crop: PhotoCrop | null;
  /** Why the server refused the uncropped photo, if it did. */
  problem: string | null;
}

/** Keep the photo covering the frame: it may move at most its overhang each way. */
function clampOffset(value: number, shown: number, frame: number) {
  'worklet';
  const max = Math.max(0, (shown - frame) / 2);
  return Math.min(max, Math.max(-max, value));
}

function clampZoom(value: number, maxZoom: number) {
  'worklet';
  return Math.min(maxZoom, Math.max(1, value));
}

const round = (value: number) => Math.round(value * 10000) / 10000;

function CropEditor({
  request,
  onDone,
}: Readonly<{
  request: PhotoCropRequest;
  onDone: (crop: PhotoCrop | null) => void;
}>) {
  const window = useWindowDimensions();
  const frameWidth = Math.min(
    window.width - 48,
    window.height * 0.5 * ID_PHOTO_ASPECT,
  );
  const frameHeight = frameWidth / ID_PHOTO_ASPECT;
  // At zoom 1 the photo just covers the frame.
  const base = Math.max(
    frameWidth / request.width,
    frameHeight / request.height,
  );
  const baseWidth = request.width * base;
  const baseHeight = request.height * base;
  // Zooming stops where the cut would be too small to print sharply.
  const maxZoom = maxPhotoZoom(frameWidth / base, MAX_ZOOM);
  // The frame resizes from the largest box down to the smallest cut that prints sharply.
  const frameMin = Math.min(
    frameWidth,
    Math.max(MIN_FRAME_PX, ID_PHOTO_SAFE_CROP_PX * base),
  );
  const safeCropPx = ID_PHOTO_SAFE_CROP_PX;
  /** The zoom limit for a frame `width` wide: its cut stays printable. */
  const zoomLimit = (width: number) => {
    'worklet';
    return Math.min(MAX_ZOOM, Math.max(1, width / (base * safeCropPx)));
  };

  // Start on the suggested frame: zoom so its width fills the frame, then centre it.
  const start = (() => {
    const crop = request.crop;
    if (!crop) {
      return { zoom: 1, x: 0, y: 0 };
    }
    const zoom = clampZoom(frameWidth / (crop.width * baseWidth), maxZoom);
    const shownWidth = baseWidth * zoom;
    const shownHeight = baseHeight * zoom;
    return {
      zoom,
      x: clampOffset(
        (shownWidth - frameWidth) / 2 - crop.x * shownWidth,
        shownWidth,
        frameWidth,
      ),
      y: clampOffset(
        (shownHeight - frameHeight) / 2 - crop.y * shownHeight,
        shownHeight,
        frameHeight,
      ),
    };
  })();

  const zoom = useSharedValue(start.zoom);
  const offsetX = useSharedValue(start.x);
  const offsetY = useSharedValue(start.y);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStart = useSharedValue(1);
  const frame = useSharedValue(frameWidth);
  const resizeStart = useSharedValue(frameWidth);

  const reclamp = () => {
    'worklet';
    offsetX.value = clampOffset(
      offsetX.value,
      baseWidth * zoom.value,
      frame.value,
    );
    offsetY.value = clampOffset(
      offsetY.value,
      baseHeight * zoom.value,
      frame.value / ID_PHOTO_ASPECT,
    );
  };

  const pan = Gesture.Pan()
    .onStart(() => {
      panStartX.value = offsetX.value;
      panStartY.value = offsetY.value;
    })
    .onUpdate(event => {
      offsetX.value = panStartX.value + event.translationX;
      offsetY.value = panStartY.value + event.translationY;
      reclamp();
    });
  const pinch = Gesture.Pinch()
    .onStart(() => {
      pinchStart.value = zoom.value;
    })
    .onUpdate(event => {
      zoom.value = clampZoom(
        pinchStart.value * event.scale,
        zoomLimit(frame.value),
      );
      reclamp();
    });
  const gesture = Gesture.Simultaneous(pan, pinch);

  // Corner drag: the frame stays centred and keeps 7:9, so a drag along the corner's
  // diagonal moves the corner with the finger.
  const resize = Gesture.Pan()
    .onStart(() => {
      resizeStart.value = frame.value;
    })
    .onUpdate(event => {
      const next =
        resizeStart.value +
        event.translationX +
        event.translationY * ID_PHOTO_ASPECT;
      frame.value = Math.min(frameWidth, Math.max(frameMin, next));
      zoom.value = Math.min(zoom.value, zoomLimit(frame.value));
      reclamp();
    });

  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value },
      { translateY: offsetY.value },
      { scale: zoom.value },
    ],
  }));

  const stageHeight = frameHeight + 48;
  const centreX = window.width / 2;
  const centreY = stageHeight / 2;
  const frameStyle = useAnimatedStyle(() => {
    const width = frame.value;
    const height = width / ID_PHOTO_ASPECT;
    return {
      left: centreX - width / 2 - SHADE_WIDTH,
      top: centreY - height / 2 - SHADE_WIDTH,
      width: width + 2 * SHADE_WIDTH,
      height: height + 2 * SHADE_WIDTH,
    };
  });
  const handleStyle = useAnimatedStyle(() => ({
    left: centreX + frame.value / 2 - HANDLE_SIZE / 2,
    top: centreY + frame.value / ID_PHOTO_ASPECT / 2 - HANDLE_SIZE / 2,
  }));

  const stepZoom = (step: number) => {
    zoom.value = clampZoom(zoom.value + step, zoomLimit(frame.value));
    reclamp();
  };

  const apply = () => {
    const cutWidth = frame.value;
    const cutHeight = cutWidth / ID_PHOTO_ASPECT;
    const shownWidth = baseWidth * zoom.value;
    const shownHeight = baseHeight * zoom.value;
    const width = Math.min(1, cutWidth / shownWidth);
    const height = Math.min(1, cutHeight / shownHeight);
    const x = ((shownWidth - cutWidth) / 2 - offsetX.value) / shownWidth;
    const y = ((shownHeight - cutHeight) / 2 - offsetY.value) / shownHeight;
    onDone({
      x: round(Math.min(1 - width, Math.max(0, x))),
      y: round(Math.min(1 - height, Math.max(0, y))),
      width: round(width),
      height: round(height),
    });
  };

  return (
    <>
      <View style={[styles.stage, { height: stageHeight }]}>
        <GestureDetector gesture={gesture}>
          <View style={StyleSheet.absoluteFill}>
            <Animated.View
              style={[
                styles.photo,
                {
                  width: baseWidth,
                  height: baseHeight,
                  left: (window.width - baseWidth) / 2,
                  top: (stageHeight - baseHeight) / 2,
                },
                photoStyle,
              ]}
            >
              <Image
                source={{ uri: request.uri }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            {/* The frame; its wide border dims everything outside it. */}
            <Animated.View
              pointerEvents="none"
              style={[styles.shade, frameStyle]}
            >
              <View style={styles.frame} />
            </Animated.View>
          </View>
        </GestureDetector>
        {frameMin < frameWidth ? (
          <GestureDetector gesture={resize}>
            <Animated.View
              style={[styles.handle, handleStyle]}
              hitSlop={12}
              accessibilityLabel="Drag to resize the frame"
            />
          </GestureDetector>
        ) : null}
      </View>

      <View style={styles.zoomRow}>
        <TouchableOpacity
          style={styles.zoomButton}
          onPress={() => stepZoom(-ZOOM_STEP)}
          accessibilityRole="button"
          accessibilityLabel="Zoom out"
        >
          <Minus size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.zoomHint}>
          Drag, pinch, or drag the corner to resize
        </Text>
        <TouchableOpacity
          style={styles.zoomButton}
          onPress={() => stepZoom(ZOOM_STEP)}
          accessibilityRole="button"
          accessibilityLabel="Zoom in"
        >
          <Plus size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {request.problem ? (
        <View style={styles.problem}>
          <AlertTriangle size={14} color="#92400e" />
          <Text style={styles.problemText}>
            {request.problem} Frame just one face, or choose another photo if it
            still fails.
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.cancel]}
          onPress={() => onDone(null)}
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.use]}
          onPress={apply}
          accessibilityRole="button"
        >
          <Text style={styles.useText}>Use photo</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

export function PhotoCropModal({
  request,
  onDone,
}: Readonly<{
  request: PhotoCropRequest | null;
  onDone: (crop: PhotoCrop | null) => void;
}>) {
  return (
    <Modal
      visible={request !== null}
      animationType="slide"
      onRequestClose={() => onDone(null)}
    >
      {/* Gestures inside a Modal need their own root view on Android. */}
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaView style={styles.root}>
          <Text style={styles.title}>Crop the photo</Text>
          <Text style={styles.subtitle}>
            Fit the face in the frame, with a little space above the head. The
            school&apos;s ID card background is added when the photo is saved.
          </Text>
          {request ? (
            <CropEditor key={request.uri} request={request} onDone={onDone} />
          ) : null}
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0f172a' },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 13,
    color: '#cbd5e1',
    textAlign: 'center',
    marginHorizontal: 24,
    marginTop: 6,
    marginBottom: 12,
  },
  stage: { width: '100%', overflow: 'hidden' },
  photo: { position: 'absolute' },
  shade: {
    position: 'absolute',
    borderWidth: SHADE_WIDTH,
    borderColor: 'rgba(15, 23, 42, 0.65)',
  },
  frame: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 6,
  },
  handle: {
    position: 'absolute',
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    borderWidth: 3,
    borderColor: '#fff',
    backgroundColor: PRIMARY,
  },
  zoomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 24,
    marginTop: 12,
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomHint: { fontSize: 12, color: '#cbd5e1' },
  problem: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 24,
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#fffbeb',
  },
  problemText: { flex: 1, fontSize: 12, color: '#92400e' },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 24,
    marginTop: 'auto',
    marginBottom: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancel: { backgroundColor: 'rgba(255, 255, 255, 0.12)' },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  use: { backgroundColor: PRIMARY },
  useText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
