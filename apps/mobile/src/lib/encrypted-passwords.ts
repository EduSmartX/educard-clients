/**
 * Every request that sends a password goes through here, so the password travels
 * encrypted like the login (protocol: packages/shared/src/utils/login-encryption.ts).
 *
 * Usage: apiClient.post(url, await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.X, body))
 */

import {
  encryptPasswordFields,
  type EncryptedPasswordPurpose,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import { nativeLoginEncryptor } from '@/lib/login-encryptor';

export function withEncryptedPasswords(
  purpose: EncryptedPasswordPurpose,
  body: object,
) {
  return encryptPasswordFields(apiClient, purpose, body, nativeLoginEncryptor);
}
