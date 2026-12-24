/**
 * Runtime permission helpers.
 *
 * Manifest/Info.plist declarations alone are not enough: Android dangerous
 * permissions and iOS privacy permissions must also be requested at run time.
 * Each one is asked only when the feature that needs it is first used (camera
 * here, contacts in lib/contacts.ts, location in lib/location.ts), never at launch.
 * iOS uses react-native-permissions, whose native handlers are compiled in by
 * setup_permissions in ios/Podfile (re-run `pod install` after changing it).
 */

import { Alert, Linking, PermissionsAndroid, Platform } from 'react-native';
import { PERMISSIONS, RESULTS, check, request } from 'react-native-permissions';

/** Android 9 (API 28) and below; newer releases use scoped storage with no prompt. */
const LEGACY_STORAGE_MAX_API = 28;

export async function ensureLegacyStorageWritePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const apiLevel =
    typeof Platform.Version === 'number'
      ? Platform.Version
      : Number.parseInt(String(Platform.Version), 10);

  if (Number.isFinite(apiLevel) && apiLevel > LEGACY_STORAGE_MAX_API) {
    return true;
  }

  const permission = PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE;
  if (await PermissionsAndroid.check(permission)) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission, {
    title: 'Allow saving files',
    message:
      'EduCard needs storage access to save downloads to your Downloads folder.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });

  return result === PermissionsAndroid.RESULTS.GRANTED;
}

function showCameraSettingsAlert(): void {
  Alert.alert(
    'Camera Access Needed',
    'Camera access is turned off for EduCard. Turn it on in Settings to take a photo.',
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => void Linking.openSettings() },
    ],
  );
}

/**
 * Check/request the camera right before opening it. Resolves with no dialog
 * when access is already granted. Needed on iOS because react-native-image-picker
 * presents the camera without checking, so a refused permission shows an
 * unusable camera screen.
 */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showCameraSettingsAlert();
    } else {
      Alert.alert(
        'Permission Required',
        'Camera permission is required to take a photo.',
      );
    }
    return false;
  }

  if (Platform.OS !== 'ios') {
    return true;
  }

  let status = await check(PERMISSIONS.IOS.CAMERA);
  if (status === RESULTS.DENIED) {
    status = await request(PERMISSIONS.IOS.CAMERA);
  }
  if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) {
    return true;
  }
  if (status === RESULTS.BLOCKED) {
    showCameraSettingsAlert();
  } else {
    Alert.alert(
      'Camera Unavailable',
      'The camera is not available on this device.',
    );
  }
  return false;
}
