/**
 * node-forge implementation of the encrypted login for Android and iOS (protocol and
 * its limits: packages/shared/src/utils/login-encryption.ts). React Native has no Web
 * Crypto, so the same steps are done with forge.
 *
 * Randomness: forge falls back to Math.random when it finds no secure source, so this
 * never lets forge pick random bytes. The AES key, IV and OAEP seed all come from
 * crypto.getRandomValues, which react-native-get-random-values (imported first in
 * index.js) backs with the OS secure random generator. If it is missing, login fails
 * instead of encrypting weakly.
 *
 * Keeps the password out of the request body. It cannot protect against a compromised
 * phone or app, or anyone who can read the app's memory.
 */

import { LOGIN_ENCRYPTION, type LoginEncryptor } from '@educard/shared';
import forge from 'node-forge';

function secureRandomBytes(length: number): string {
  const getRandomValues = globalThis.crypto?.getRandomValues;
  if (typeof getRandomValues !== 'function') {
    throw new TypeError('Secure login is unavailable on this device.');
  }
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(length));
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return binary;
}

/**
 * AES-GCM encrypt the plaintext and wrap the key with RSA-OAEP. The label is ASCII, so
 * forge's byte string equals its UTF-8 bytes. The ciphertext is followed by the 16-byte
 * tag, as the backend expects. OAEP and MGF1 both use SHA-256 (forge defaults to SHA-1),
 * and the 32-byte seed (the SHA-256 digest length) is passed in so forge never uses its
 * own random generator.
 */
function encryptWithForge(publicKeyBase64: string, plaintext: string): string {
  const publicKey = forge.pki.publicKeyFromAsn1(
    forge.asn1.fromDer(forge.util.decode64(publicKeyBase64)),
  ) as forge.pki.rsa.PublicKey;

  const label = LOGIN_ENCRYPTION.OAEP_LABEL;
  const aesKey = secureRandomBytes(LOGIN_ENCRYPTION.AES_KEY_BYTES);
  const iv = secureRandomBytes(LOGIN_ENCRYPTION.GCM_IV_BYTES);

  const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
  cipher.start({
    iv,
    additionalData: label,
    tagLength: LOGIN_ENCRYPTION.GCM_TAG_BITS,
  });
  cipher.update(forge.util.createBuffer(forge.util.encodeUtf8(plaintext)));
  if (!cipher.finish()) {
    throw new Error('Secure login is unavailable on this device.');
  }
  const ciphertext = cipher.output.getBytes() + cipher.mode.tag.getBytes();

  const wrappedKey = publicKey.encrypt(aesKey, 'RSA-OAEP', {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha256.create() },
    label,
    seed: secureRandomBytes(32),
  });

  return forge.util.encode64(wrappedKey + iv + ciphertext);
}

/** forge is synchronous; any error it throws still reaches callers as a rejection. */
export const nativeLoginEncryptor: LoginEncryptor = (
  publicKeyBase64,
  plaintext,
) => Promise.resolve().then(() => encryptWithForge(publicKeyBase64, plaintext));
