/**
 * How schools, staff and tickets look everywhere in the console: avatars, status pills
 * and role / type badges, so the same thing always gets the same colour.
 */
import { useState } from 'react';
import {
  FEEDBACK_STATUS,
  USER_ROLES,
  type EducardStaff,
  type PlatformOrganizationRow,
} from '@educard/shared';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { cn } from '@/lib/utils';
import { StatusPill, ToneBadge, type Tone } from '../console/badges';
import { humanize } from '../../utils/platform-format';

/* --------------------------------- Avatars --------------------------------- */

const AVATAR_COLOURS = [
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-emerald-100 text-emerald-700',
];

function initials(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  return (
    words.length > 1 ? `${words[0][0]}${words[1][0]}` : (words[0] ?? '?').slice(0, 2)
  ).toUpperCase();
}

/** Initials in a colour picked from the name, so a school or person keeps its colour everywhere. */
export function NameAvatar({ name, className }: Readonly<{ name: string; className?: string }>) {
  const hash = [...name].reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0);
  return (
    <span
      aria-hidden
      className={cn(
        'text-2xs flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-white',
        AVATAR_COLOURS[hash % AVATAR_COLOURS.length],
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

interface StaffAvatarProps {
  name: string;
  photoUrl?: string | null;
  className?: string;
}

/** Profile picture, or coloured initials when there is none (or it fails to load). */
export function StaffAvatar({ name, photoUrl, className }: Readonly<StaffAvatarProps>) {
  const [failed, setFailed] = useState(false);
  if (!photoUrl || failed) {
    return <NameAvatar name={name} className={className} />;
  }
  return (
    <img
      src={getMediaUrl(photoUrl)}
      alt=""
      onError={() => setFailed(true)}
      className={cn('h-8 w-8 flex-shrink-0 rounded-full object-cover ring-1 ring-white', className)}
    />
  );
}

/* --------------------------------- Schools --------------------------------- */

type SchoolState = Pick<PlatformOrganizationRow, 'approval_status' | 'is_active'>;

/** One status per school: rejected / pending approval / inactive / active. */
export function schoolStatus({ approval_status: status, is_active: isActive }: SchoolState): {
  tone: Tone;
  label: string;
} {
  if (status === 'rejected') {
    return { tone: 'rose', label: 'Rejected' };
  }
  if (status === 'pending') {
    return { tone: 'amber', label: 'Pending approval' };
  }
  return isActive ? { tone: 'emerald', label: 'Active' } : { tone: 'slate', label: 'Inactive' };
}

export function SchoolStatusPill({ school }: Readonly<{ school: SchoolState }>) {
  const { tone, label } = schoolStatus(school);
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

/* ---------------------------------- Staff ---------------------------------- */

const ROLE_TONES: Record<string, Tone> = {
  [USER_ROLES.EDUCARD_ADMIN]: 'violet',
  [USER_ROLES.EDUCARD_AGENT]: 'blue',
  [USER_ROLES.EDUCARD_ENGINEER]: 'amber',
};

export function StaffRoleBadge({ role, label }: Readonly<{ role: string; label: string }>) {
  return <ToneBadge tone={ROLE_TONES[role] ?? 'blue'}>{label}</ToneBadge>;
}

/** Inactive / waiting for the invite to be used / active. */
export function StaffStatusPill({
  staff,
  inviteLabel = 'Invite sent',
}: Readonly<{ staff: EducardStaff; inviteLabel?: string }>) {
  if (!staff.is_active) {
    return <StatusPill tone="slate">Inactive</StatusPill>;
  }
  if (staff.invite_pending) {
    return <StatusPill tone="amber">{inviteLabel}</StatusPill>;
  }
  return <StatusPill tone="emerald">Active</StatusPill>;
}

/* --------------------------------- Tickets --------------------------------- */

/** Ticket status colours, the same everywhere a ticket appears. */
export const TICKET_STATUS_TONES: Record<string, Tone> = {
  [FEEDBACK_STATUS.OPEN]: 'rose',
  [FEEDBACK_STATUS.IN_PROGRESS]: 'amber',
  [FEEDBACK_STATUS.RESOLVED]: 'emerald',
  [FEEDBACK_STATUS.CLOSED]: 'slate',
};

const TYPE_TONES: Record<string, Tone> = {
  complaint: 'rose',
  improvement: 'blue',
  suggestion: 'violet',
};

export function TicketStatusPill({ status, label }: Readonly<{ status: string; label?: string }>) {
  return (
    <StatusPill tone={TICKET_STATUS_TONES[status] ?? 'slate'}>
      {label ?? humanize(status)}
    </StatusPill>
  );
}

export function TicketTypeBadge({ type, label }: Readonly<{ type: string; label?: string }>) {
  return <ToneBadge tone={TYPE_TONES[type] ?? 'slate'}>{label ?? humanize(type)}</ToneBadge>;
}
