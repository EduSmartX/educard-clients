/**
 * Links that open the app: a shipment QR holds a normal web link,
 * https://<backend>/shipments/<token>/. With the app installed, Android (App Links) and
 * iOS (Universal Links) hand it to the app instead of the browser; educard://shipments/
 * <token> works too (handy for testing). Without the app, the link opens the web page.
 */

import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { API_CONFIG } from '@/constants/config';

// Tokens are URL-safe base64 (letters, digits, "-" and "_").
const SHIPMENT_LINK = /\/shipments\/([A-Za-z0-9_-]{8,128})\/?(?:[?#].*)?$/;
const WEB_LINK_HOST = /^https?:\/\/([^/?#:]+)/i;

/** The host this build's API runs on (e.g. the production Cloud Run host). */
const API_HOST =
  WEB_LINK_HOST.exec(API_CONFIG.BASE_URL)?.[1]?.toLowerCase() ?? '';

/**
 * The shipment token in a scanned QR link, or null for any other link.
 *
 * Web links must point at this build's own backend: a QR from the other environment
 * (dev vs prod) is refused, so its token is never sent to a server it does not belong
 * to. The educard:// scheme carries no host and is accepted as is.
 */
export function shipmentTokenFromUrl(url: string | null | undefined) {
  if (!url) {
    return null;
  }
  const host = WEB_LINK_HOST.exec(url)?.[1]?.toLowerCase();
  if (host && host !== API_HOST) {
    return null;
  }
  const match = SHIPMENT_LINK.exec(url);
  return match ? match[1] : null;
}

/**
 * The shipment token from the link the app was opened with (cold start) or received
 * while running, until `clear` is called once it has been shown.
 */
export function useShipmentLink() {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Linking.getInitialURL().then(url => {
      const found = shipmentTokenFromUrl(url);
      if (active && found) {
        setToken(found);
      }
    });
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const found = shipmentTokenFromUrl(url);
      if (found) {
        setToken(found);
      }
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const clear = useCallback(() => setToken(null), []);
  return { token, clear };
}
