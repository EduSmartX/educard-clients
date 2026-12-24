/**
 * FormPhotoUpload - Profile photo picker (camera + gallery) for forms that save the photo
 * together with the record (new student / teacher, the staff editor): each pick is cropped
 * to the ID card frame and only shows; nothing is uploaded until the form is saved. The
 * photo rules are shown below.
 */

import { Camera, ImageIcon, X, User } from 'lucide-react-native';
import { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActionSheetIOS,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
} from 'react-native-image-picker';

import {
  FramedPhotoView,
  type FramedPhoto,
} from '@/components/common/FramedPhoto';
import { PhotoRules } from '@/components/common/PhotoRules';
import { usePhotoCropper } from '@/hooks/usePhotoCropper';
import { ensureCameraPermission } from '@/lib/permissions';

// Big enough that the cropped face stays sharp, small enough to upload quickly.
const PICK_MAX_SIDE = 1600;
const PREVIEW_SIZE = 90;

interface FormPhotoUploadProps {
  label?: string;
  imageUri: string | null;
  /** The chosen photo's crop, for a preview of just the cropped part. */
  framed?: FramedPhoto | null;
  onImageSelected: (
    uri: string | null,
    asset: Asset | null,
    framed: FramedPhoto | null,
  ) => void;
  /** True while the server looks for the face, before the crop frame opens. */
  onPreparingChange?: (preparing: boolean) => void;
  disabled?: boolean;
  name?: string;
  gender?: string;
}

export function FormPhotoUpload({
  label = 'Profile Photo',
  imageUri,
  framed,
  onImageSelected,
  onPreparingChange,
  disabled,
  name,
  gender: _gender,
}: FormPhotoUploadProps) {
  const { requestCrop, preparing, cropModal } = usePhotoCropper();
  const busy = disabled || preparing;

  useEffect(() => {
    onPreparingChange?.(preparing);
  }, [preparing, onPreparingChange]);

  /** Crop the picked photo; a cancelled crop keeps the current photo. */
  const choose = async (asset: Asset | undefined) => {
    if (!asset?.uri) return;
    const photo = await requestCrop(asset.uri);
    if (photo) onImageSelected(asset.uri, asset, photo);
  };

  const pickFromCamera = async () => {
    if (!(await ensureCameraPermission())) {
      return;
    }

    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: PICK_MAX_SIDE,
      maxHeight: PICK_MAX_SIDE,
      saveToPhotos: false,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert(
        'Camera Unavailable',
        result.errorMessage ?? 'Camera permission is required to take a photo.',
      );
      return;
    }
    await choose(result.assets?.[0]);
  };

  const pickFromGallery = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: PICK_MAX_SIDE,
      maxHeight: PICK_MAX_SIDE,
      selectionLimit: 1,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert(
        'Gallery Unavailable',
        result.errorMessage ??
          'Photo library permission is required to choose a photo.',
      );
      return;
    }
    await choose(result.assets?.[0]);
  };

  const showOptions = () => {
    if (busy) return;
    if (Platform.OS === 'ios') {
      const opts = imageUri
        ? ['Take Photo', 'Choose from Gallery', 'Remove Photo', 'Cancel']
        : ['Take Photo', 'Choose from Gallery', 'Cancel'];
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: opts,
          cancelButtonIndex: opts.length - 1,
          destructiveButtonIndex: imageUri ? 2 : undefined,
        },
        idx => {
          if (idx === 0) void pickFromCamera();
          else if (idx === 1) void pickFromGallery();
          else if (idx === 2 && imageUri) onImageSelected(null, null, null);
        },
      );
    } else {
      Alert.alert('Upload Photo', 'Choose an option', [
        { text: 'Camera', onPress: () => void pickFromCamera() },
        { text: 'Gallery', onPress: () => void pickFromGallery() },
        ...(imageUri
          ? [
              {
                text: 'Remove',
                style: 'destructive' as const,
                onPress: () => onImageSelected(null, null, null),
              },
            ]
          : []),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  };

  // Initials fallback
  const initials = name
    ? name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '';

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.photoArea}
        onPress={showOptions}
        activeOpacity={0.7}
      >
        {imageUri ? (
          <View style={styles.photoWrapper}>
            {framed?.uri === imageUri ? (
              <FramedPhotoView
                photo={framed}
                width={PREVIEW_SIZE}
                height={PREVIEW_SIZE}
                style={styles.photo}
              />
            ) : (
              <Image source={{ uri: imageUri }} style={styles.photo} />
            )}
            {preparing && (
              <View style={styles.preparing}>
                <ActivityIndicator color="#fff" />
              </View>
            )}
            {!busy && (
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => onImageSelected(null, null, null)}
              >
                <X size={14} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.placeholder}>
            {preparing && <ActivityIndicator color="#7c3aed" />}
            {!preparing && initials ? (
              <Text style={styles.initials}>{initials}</Text>
            ) : null}
            {!preparing && !initials ? (
              <User size={32} color="#94a3b8" />
            ) : null}
          </View>
        )}
        <View style={styles.actions}>
          <View style={styles.actionBtn}>
            <Camera size={16} color="#7c3aed" />
            <Text style={styles.actionText}>Camera</Text>
          </View>
          <View style={styles.actionBtn}>
            <ImageIcon size={16} color="#7c3aed" />
            <Text style={styles.actionText}>Gallery</Text>
          </View>
        </View>
        <Text style={styles.hint}>
          Tap to take or choose a photo. It is saved with the form.
        </Text>
      </TouchableOpacity>
      <View style={styles.rules}>
        <PhotoRules />
      </View>
      {cropModal}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 8 },
  photoArea: {
    alignItems: 'center',
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    borderStyle: 'dashed',
    backgroundColor: '#f8fafc',
  },
  photoWrapper: { position: 'relative' },
  preparing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 45,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#7c3aed',
  },
  removeBtn: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 28, fontWeight: '700', color: '#7c3aed' },
  actions: { flexDirection: 'row', gap: 16, marginTop: 12 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#ede9fe',
  },
  actionText: { fontSize: 12, fontWeight: '600', color: '#7c3aed' },
  hint: { fontSize: 12, color: '#94a3b8', marginTop: 6, textAlign: 'center' },
  rules: { marginTop: 10 },
});
