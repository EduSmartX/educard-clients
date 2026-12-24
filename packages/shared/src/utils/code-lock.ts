/**
 * Wrong-code lock and security questions, shared by web and mobile.
 *
 * Five wrong codes (password reset, email or phone change, Sync Profiles) make the
 * backend answer 423 with error_code "code_locked" for 30 minutes. Each app's API client
 * passes those errors to emitCodeLock; one dialog per app listens with onCodeLock, shows
 * the lock and lets the user answer a security question to unlock early. Answers travel
 * encrypted like passwords (purposes security_questions and security_unlock).
 */

import type { AxiosInstance } from "axios";
import {
  ENCRYPTED_PASSWORD_PURPOSE,
  encryptPasswordFields,
  type LoginEncryptor,
} from "./login-encryption";

export const CODE_LOCK_ERROR_CODE = "code_locked";
export const CODE_LOCK_STATUS = 423;

export const SECURITY_QUESTION_ENDPOINTS = {
  QUESTIONS: "/auth/security-questions/",
  UNLOCK: "/auth/security-questions/unlock/",
} as const;

export interface SecurityQuestionOption {
  key: string;
  text: string;
}

/** "login" is the wrong-password sign-in lock; codes when absent. */
export type CodeLockType = "codes" | "login";

const CODE_LOCK_TITLES: Record<CodeLockType, string> = {
  codes: "Verification codes locked",
  login: "Sign-in locked",
};

/** Who to unlock: the username or email the locked request was made for. */
export interface CodeLockIdentifier {
  username?: string;
  email?: string;
}

export interface CodeLockInfo {
  locked_until: string;
  minutes_left: number;
  can_answer: boolean;
  security_questions: SecurityQuestionOption[];
  lock_type?: CodeLockType;
  identifier?: CodeLockIdentifier;
}

export interface CodeLockEvent {
  message: string;
  lock: CodeLockInfo;
  identifier: CodeLockIdentifier;
}

export interface SecurityQuestionsData {
  questions: SecurityQuestionOption[];
  selected: string[];
  required: number;
}

export interface SecurityAnswerInput {
  question: string;
  answer: string;
}

/** The lock in a 423 code_locked response body, or null for any other response. */
export function readCodeLock(
  status: number | undefined,
  data: unknown,
): { message: string; lock: CodeLockInfo } | null {
  if (status !== CODE_LOCK_STATUS || !data || typeof data !== "object") {
    return null;
  }
  const body = data as {
    error_code?: string;
    message?: string;
    data?: CodeLockInfo;
  };
  if (body.error_code !== CODE_LOCK_ERROR_CODE || !body.data) {
    return null;
  }
  return { message: body.message ?? "", lock: body.data };
}

/** True for an API error that is a code lock (the app's dialog already shows it). */
export function isCodeLockError(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: unknown } })
    ?.response;
  return readCodeLock(response?.status, response?.data) !== null;
}

/** The username or email sent in a request body (JSON string or object), if any. */
export function identifierFromBody(body: unknown): CodeLockIdentifier {
  let parsed: unknown = body;
  if (typeof body === "string") {
    try {
      parsed = JSON.parse(body);
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== "object") {
    return {};
  }
  const { username, email } = parsed as Record<string, unknown>;
  if (typeof username === "string" && username) {
    return { username };
  }
  if (typeof email === "string" && email) {
    return { email };
  }
  return {};
}

/** Who the lock is for: the server names it for a sign-in lock (the login body is
 * encrypted), otherwise the username or email in the request body. */
export function codeLockIdentifier(
  lock: CodeLockInfo,
  body: unknown,
): CodeLockIdentifier {
  if (lock.identifier?.username || lock.identifier?.email) {
    return lock.identifier;
  }
  return identifierFromBody(body);
}

/** Dialog title for the lock: wrong codes or wrong passwords. */
export function codeLockTitle(lock: CodeLockInfo | undefined): string {
  return CODE_LOCK_TITLES[lock?.lock_type ?? "codes"];
}

type CodeLockListener = (event: CodeLockEvent) => void;
const listeners = new Set<CodeLockListener>();

export function onCodeLock(listener: CodeLockListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitCodeLock(event: CodeLockEvent): void {
  listeners.forEach((listener) => listener(event));
}

/** Security question calls; `encrypt` is the app's login encryptor. */
export function createSecurityQuestionsApi(
  client: AxiosInstance,
  encrypt: LoginEncryptor,
) {
  return {
    async get(): Promise<SecurityQuestionsData> {
      const response = await client.get<{ data: SecurityQuestionsData }>(
        SECURITY_QUESTION_ENDPOINTS.QUESTIONS,
      );
      return response.data.data;
    },

    async save(
      currentPassword: string,
      answers: SecurityAnswerInput[],
    ): Promise<{ message: string; data: SecurityQuestionsData }> {
      const body: Record<string, string> = {
        current_password: currentPassword,
      };
      answers.forEach((item, index) => {
        body[`question_${index + 1}`] = item.question;
        body[`answer_${index + 1}`] = item.answer;
      });
      const response = await client.put<{
        message: string;
        data: SecurityQuestionsData;
      }>(
        SECURITY_QUESTION_ENDPOINTS.QUESTIONS,
        await encryptPasswordFields(
          client,
          ENCRYPTED_PASSWORD_PURPOSE.SECURITY_QUESTIONS,
          body,
          encrypt,
        ),
      );
      return response.data;
    },

    async unlock(
      identifier: CodeLockIdentifier,
      question: string,
      answer: string,
    ): Promise<string> {
      const response = await client.post<{ message: string }>(
        SECURITY_QUESTION_ENDPOINTS.UNLOCK,
        await encryptPasswordFields(
          client,
          ENCRYPTED_PASSWORD_PURPOSE.SECURITY_UNLOCK,
          { ...identifier, question, answer },
          encrypt,
        ),
      );
      return response.data.message;
    },
  };
}
