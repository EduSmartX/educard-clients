import { ErrorMessages, safeExternalUrl } from '@educard/shared';
import { Alert, Linking } from 'react-native';

/**
 * Open a link from the server only if it is a web, phone or email link, so it cannot
 * launch another app through a custom scheme.
 */
export function openExternalLink(url: string | null | undefined): void {
  const safe = safeExternalUrl(url);
  if (!safe) {
    Alert.alert('Error', ErrorMessages.UNSAFE_LINK);
    return;
  }
  Linking.openURL(safe).catch(() =>
    Alert.alert('Error', ErrorMessages.LINK_OPEN_FAILED),
  );
}
