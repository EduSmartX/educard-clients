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
 * Every other request that sends a password (reset, change, set-password link,
 * temporary passwords) uses the same keys and challenges: encryptPasswordFields() below.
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

/** POST /auth/login-challenge/ and check the answer before trusting its key. */
async function fetchChallenge(
  client: AxiosInstance,
): Promise<LoginChallengeResponse> {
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
  return data;
}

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
  const data = await fetchChallenge(client);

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

// ---------------------------------------------------------------------------
// Every other request that carries a password (reset, change, set, temporary)
// ---------------------------------------------------------------------------

/**
 * One purpose per endpoint. The backend refuses a ciphertext made for another purpose,
 * and refuses these endpoints' passwords in plain text. Must match the backend's
 * `EncryptedPasswordPurpose` in edusphere/authentication/constants.py.
 */
export const ENCRYPTED_PASSWORD_PURPOSE = {
  PASSWORD_RESET: "password_reset",
  CHANGE_PASSWORD: "change_password",
  PROFILE_SYNC: "profile_sync",
  SWITCH_PROFILE: "switch_profile",
  SET_PASSWORD: "set_password",
  STUDENT_TEMPORARY_PASSWORD: "student_temporary_password",
  CLASS_PASSWORD_RESET: "class_password_reset",
  STAFF_PASSWORD_RESET: "staff_password_reset",
  SECURITY_QUESTIONS: "security_questions",
  SECURITY_UNLOCK: "security_unlock",
} as const;

export type EncryptedPasswordPurpose =
  (typeof ENCRYPTED_PASSWORD_PURPOSE)[keyof typeof ENCRYPTED_PASSWORD_PURPOSE];

/**
 * The body fields each purpose encrypts: its passwords, plus the OTP or set-password
 * token that authorises the change (hidden too, and tied to the one-time challenge).
 * Same lists as the backend's EncryptedPasswordPurpose.FIELDS.
 */
const ENCRYPTED_FIELDS: Record<EncryptedPasswordPurpose, readonly string[]> = {
  password_reset: ["new_password", "confirm_password", "otp"],
  change_password: ["old_password", "new_password", "confirm_password"],
  profile_sync: ["new_password", "confirm_password", "otp"],
  switch_profile: ["password"],
  set_password: ["password", "confirm_password", "token"],
  student_temporary_password: ["new_password", "confirm_password"],
  class_password_reset: ["new_password", "confirm_password"],
  staff_password_reset: ["password"],
  security_questions: ["current_password", "answer_1", "answer_2", "answer_3"],
  security_unlock: ["answer"],
};

/**
 * Turn a request body into one whose password fields travel encrypted.
 *
 * Takes the endpoint's usual body, e.g. { email, otp, new_password, confirm_password },
 * and returns { email, kid, encrypted_credentials }: the purpose's fields are encrypted
 * (with a fresh one-time challenge), every other field stays as it was. The ciphertext
 * opens to {"v": 1, "purpose", "challenge", "fields": {...}}.
 *
 * Call it right before each request (a challenge works once and expires in minutes),
 * and keep the plain body only in local variables.
 */
export async function encryptPasswordFields(
  client: AxiosInstance,
  purpose: EncryptedPasswordPurpose,
  body: object,
  encrypt: LoginEncryptor,
): Promise<Record<string, unknown> & EncryptedLoginRequest> {
  const secretNames = ENCRYPTED_FIELDS[purpose];
  const fields: Record<string, string> = {};
  const rest: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(body)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (secretNames.includes(name)) {
      fields[name] = String(value);
    } else {
      rest[name] = value;
    }
  }

  const data = await fetchChallenge(client);
  const encrypted = await encrypt(
    data.public_key,
    JSON.stringify({
      v: LOGIN_ENCRYPTION.PROTOCOL_VERSION,
      purpose,
      challenge: data.challenge,
      fields,
    }),
  );

  return { ...rest, kid: data.kid, encrypted_credentials: encrypted };
}
