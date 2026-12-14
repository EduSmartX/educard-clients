/**
 * Encrypted login protocol, shared by web and mobile.
 *
 * Every value here must match the backend (educard-backend-api,
 * edusphere/authentication/constants.py `LoginEncryption`). Each app supplies only the
 * crypto itself (`LoginEncryptor`): Web Crypto on web, node-forge on mobile.
 *
 * Flow for one login:
 *   1. POST /auth/login-challenge/ -> { kid, algorithm, public_key, challenge }
 *   2. Encrypt {"v": 1, username, password, challenge} with that public key
 *   3. POST /auth/login/ with { kid, encrypted_credentials } only
 *
 * Encryption (the JWE "RSA-OAEP-256" + "A256GCM" pair):
 *   - random AES-256 key; AES-GCM, 12-byte random IV, 128-bit tag, OAEP_LABEL as
 *     additional authenticated data, over the UTF-8 JSON credentials;
 *   - the AES key wrapped with RSA-OAEP: SHA-256 hash, MGF1 with SHA-256, OAEP_LABEL;
 *   - encrypted_credentials = base64(wrapped key || IV || ciphertext with tag).
 *
 * What this does: the username and password never appear in the request body, so
 * DevTools, proxies and request logs show only ciphertext, and a captured request
 * cannot be replayed (the challenge works once).
 *
 * What this does NOT do: protect against malicious JavaScript or XSS on the page, a
 * compromised browser, phone or app, or anyone who can read the app's memory. They see
 * the password before it is encrypted. HTTPS is still required.
 */

import type { AxiosInstance } from "axios";

export const LOGIN_ENCRYPTION = {
  ALGORITHM: "RSA-OAEP-256+A256GCM",
  PROTOCOL_VERSION: 1,
  /** OAEP label and AES-GCM additional data. ASCII, so its UTF-8 bytes equal its chars. */
  OAEP_LABEL: "educard-login-v1",
  AES_KEY_BYTES: 32,
  GCM_IV_BYTES: 12,
  GCM_TAG_BITS: 128,
  CHALLENGE_ENDPOINT: "/auth/login-challenge/",
} as const;

/** Response of POST /auth/login-challenge/. */
export interface LoginChallengeResponse {
  kid: string;
  algorithm: string;
  /** SubjectPublicKeyInfo (DER), standard base64. */
  public_key: string;
  challenge: string;
  expires_in: number;
}

/** The only body POST /auth/login/ accepts. */
export interface EncryptedLoginRequest {
  kid: string;
  encrypted_credentials: string;
}

/**
 * Platform crypto: encrypt `plaintext` (a JSON string) for the given public key as
 * described above, and return encrypted_credentials (standard base64).
 */
export type LoginEncryptor = (
  publicKeyBase64: string,
  plaintext: string,
) => Promise<string>;

/**
 * Fetch a fresh challenge and build the encrypted login body.
 *
 * Keep the password only in the caller's local variables: do not store it in state,
 * storage or logs, and drop references once the login request finishes.
 */
export async function buildEncryptedLoginRequest(
  client: AxiosInstance,
  credentials: { username: string; password: string },
  encrypt: LoginEncryptor,
): Promise<EncryptedLoginRequest> {
  const { data } = await client.post<LoginChallengeResponse>(
    LOGIN_ENCRYPTION.CHALLENGE_ENDPOINT,
  );

  if (
    data?.algorithm !== LOGIN_ENCRYPTION.ALGORITHM ||
    typeof data.kid !== "string" ||
    !data.kid ||
    typeof data.public_key !== "string" ||
    !data.public_key ||
    typeof data.challenge !== "string" ||
    !data.challenge
  ) {
    throw new Error("Secure login is unavailable. Please try again later.");
  }

  const encrypted = await encrypt(
    data.public_key,
    JSON.stringify({
      v: LOGIN_ENCRYPTION.PROTOCOL_VERSION,
      username: credentials.username,
      password: credentials.password,
      challenge: data.challenge,
    }),
  );

  return { kid: data.kid, encrypted_credentials: encrypted };
}
