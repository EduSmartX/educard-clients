/**
 * Every request that sends a password goes through here, so the password travels
 * encrypted like the login (protocol: packages/shared/src/utils/login-encryption.ts).
 *
 * Usage: api.post(url, await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.X, body))
 */

import { encryptPasswordFields, type EncryptedPasswordPurpose } from '@educard/shared';
import api from '@/lib/api';
import { webLoginEncryptor } from '@/lib/login-encryptor';

export function withEncryptedPasswords(purpose: EncryptedPasswordPurpose, body: object) {
  return encryptPasswordFields(api, purpose, body, webLoginEncryptor);
}
