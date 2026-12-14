/**
 * Web Crypto implementation of the encrypted login (protocol and its limits:
 * packages/shared/src/utils/login-encryption.ts).
 *
 * Keeps the password out of the login request body, so DevTools and request logs show
 * only ciphertext. It cannot protect against XSS, malicious scripts or browser
 * extensions running in this page, or a compromised browser: they can read the password
 * from the form before it is encrypted. HTTPS is still required.
 */

import { LOGIN_ENCRYPTION, type LoginEncryptor } from '@educard/shared';

const encoder = new TextEncoder();

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export const webLoginEncryptor: LoginEncryptor = async (publicKeyBase64, plaintext) => {
  // Web Crypto exists only in secure contexts (HTTPS or localhost).
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Secure login needs HTTPS. Please open EduCard over https://.');
  }

  const label = encoder.encode(LOGIN_ENCRYPTION.OAEP_LABEL);

  // RSA-OAEP in Web Crypto uses the same hash (SHA-256) for OAEP and MGF1.
  const rsaKey = await subtle.importKey(
    'spki',
    base64ToBytes(publicKeyBase64),
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  );
  const aesKey = await subtle.generateKey(
    { name: 'AES-GCM', length: LOGIN_ENCRYPTION.AES_KEY_BYTES * 8 },
    true,
    ['encrypt']
  );
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(LOGIN_ENCRYPTION.GCM_IV_BYTES));

  // AES-GCM output is ciphertext followed by the 16-byte tag, as the backend expects.
  const ciphertext = new Uint8Array(
    await subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: label,
        tagLength: LOGIN_ENCRYPTION.GCM_TAG_BITS,
      },
      aesKey,
      encoder.encode(plaintext)
    )
  );
  const wrappedKey = new Uint8Array(
    await subtle.encrypt({ name: 'RSA-OAEP', label }, rsaKey, await subtle.exportKey('raw', aesKey))
  );

  const blob = new Uint8Array(wrappedKey.length + iv.length + ciphertext.length);
  blob.set(wrappedKey, 0);
  blob.set(iv, wrappedKey.length);
  blob.set(ciphertext, wrappedKey.length + iv.length);
  return bytesToBase64(blob);
};
