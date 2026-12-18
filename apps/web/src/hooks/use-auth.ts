import { useMemo, useSyncExternalStore } from 'react';
import { AUTH_STORAGE_EVENT, getParsedLocalStorageItem } from '@/lib/utils/storage';

export interface User {
  public_id: string;
  username: string;
  email: string;
  phone?: string;
  role: string;
  full_name: string;
  profile_image?: string;
  is_email_verified?: boolean;
  is_mobile_verified?: boolean;
  class_name?: string;
  roll_number?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardian_email_verified?: boolean;
  guardian_phone_verified?: boolean;
  force_password_reset?: boolean;
}

export interface Organization {
  public_id: string;
  name: string;
  organization_type: string;
  email: string;
  phone: string;
  website_url?: string;
  board_affiliation?: string;
  logo?: string;
  is_active: boolean;
  is_verified: boolean;
  is_approved: boolean;
}

const USER_KEY = 'user';
const ORGANIZATION_KEY = 'organization';

// The last value read per key, with the raw string it came from: every component sees the
// same object until the stored text changes, so a re-read never re-renders anyone.
const snapshots = new Map<string, { raw: string | null; value: unknown }>();

function readStored<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  const cached = snapshots.get(key);
  if (cached && cached.raw === raw) {
    return cached.value as T | null;
  }
  const value = getParsedLocalStorageItem<T>(key);
  snapshots.set(key, { raw, value });
  return value;
}

// This tab's updates (AUTH_STORAGE_EVENT) and other tabs' (storage events, any key: the
// snapshot check above drops the ones that did not touch the user or organization).
function subscribe(onChange: () => void): () => void {
  window.addEventListener(AUTH_STORAGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(AUTH_STORAGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

const readUser = () => readStored<User>(USER_KEY);
const readOrganization = () => readStored<Organization>(ORGANIZATION_KEY);

/** The signed-in user and their organization, as stored at login (kept in sync across tabs). */
export function useAuth() {
  const user = useSyncExternalStore(subscribe, readUser);
  const organization = useSyncExternalStore(subscribe, readOrganization);
  return useMemo(() => ({ user, organization }), [user, organization]);
}
