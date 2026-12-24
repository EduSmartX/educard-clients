/**
 * The signed-in user and organization. The full records (email, phone, guardian details)
 * live only in this tab's memory; local storage keeps just what the first screen after a
 * reload needs: the user's ID, role, display name and password-reset flag, and the
 * organization's ID and name. After a reload useAuthInit loads the full records again from
 * /auth/session/. Full records left in storage by earlier versions are trimmed on first read,
 * and the organization is always replaced or removed together with the user.
 */

import { STORAGE_KEYS } from '@/constants/app-config';
import { getParsedLocalStorageItem } from '@/lib/utils/storage';

export interface User {
  public_id: string;
  role: string;
  full_name: string;
  force_password_reset?: boolean;
  username?: string;
  email?: string;
  phone?: string;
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
}

export interface Organization {
  public_id: string;
  name: string;
  organization_type?: string;
  email?: string;
  phone?: string;
  website_url?: string;
  board_affiliation?: string;
  logo?: string;
  is_active?: boolean;
  is_verified?: boolean;
  is_approved?: boolean;
  is_rejected?: boolean;
}

const USER_KEY = STORAGE_KEYS.USER;
const ORGANIZATION_KEY = STORAGE_KEYS.ORGANIZATION;
const CHANGE_EVENT = 'auth-user-changed';

let user: User | null = null;
let organization: Organization | null = null;
let loaded = false;

function persist(): void {
  if (user) {
    const { public_id, role, full_name, force_password_reset } = user;
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({ public_id, role, full_name, force_password_reset })
    );
  } else {
    localStorage.removeItem(USER_KEY);
  }
  if (user && organization) {
    const { public_id, name } = organization;
    localStorage.setItem(ORGANIZATION_KEY, JSON.stringify({ public_id, name }));
  } else {
    localStorage.removeItem(ORGANIZATION_KEY);
  }
}

function load(): void {
  if (loaded) {
    return;
  }
  loaded = true;
  user = getParsedLocalStorageItem<User>(USER_KEY);
  organization = user ? getParsedLocalStorageItem<Organization>(ORGANIZATION_KEY) : null;
  persist();
}

function emit(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function getSessionUser(): User | null {
  load();
  return user;
}

export function getSessionOrganization(): Organization | null {
  load();
  return organization;
}

export function getSessionRole(): string | null {
  const role = getSessionUser()?.role;
  return typeof role === 'string' ? role.toLowerCase() : null;
}

export function setSession(nextUser: User, nextOrganization?: Organization | null): void {
  loaded = true;
  user = nextUser;
  organization = nextOrganization ?? null;
  persist();
  emit();
}

export function updateSessionUser(updates: object): void {
  load();
  if (!user) {
    return;
  }
  user = { ...user, ...updates } as User;
  persist();
  emit();
}

export function clearSession(): void {
  loaded = true;
  user = null;
  organization = null;
  persist();
  emit();
}

export function subscribeSession(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

// Another tab signed in, switched profile or signed out: follow what it stored.
function followOtherTab(event: StorageEvent): void {
  if (event.key !== null && event.key !== USER_KEY && event.key !== ORGANIZATION_KEY) {
    return;
  }
  load();
  const storedUser = getParsedLocalStorageItem<User>(USER_KEY);
  const storedOrganization = getParsedLocalStorageItem<Organization>(ORGANIZATION_KEY);
  if (!storedUser) {
    user = null;
    organization = null;
  } else if (storedUser.public_id !== user?.public_id) {
    user = storedUser;
    organization = storedOrganization;
  } else {
    user = { ...user, ...storedUser };
    if (storedOrganization?.public_id !== organization?.public_id) {
      organization = storedOrganization;
    }
  }
  emit();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', followOtherTab);
}
