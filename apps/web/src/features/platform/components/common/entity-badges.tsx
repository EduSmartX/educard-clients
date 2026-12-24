/**
 * How schools, staff and tickets look everywhere in the console: avatars, status pills
 * and role / type badges, so the same thing always gets the same colour. The rules
 * (labels and tones) come from @educard/shared, the same as the mobile app.
 */
import { useState } from 'react';
import {
  STAFF_ROLE_TONES,
  TICKET_STATUS_TONES,
  TICKET_TYPE_TONES,
  humanize,
  nameColourIndex,
  nameInitials,
  schoolStatus,
  staffStatus,
  type EducardStaff,
  type PlatformOrganizationRow,
} from '@educard/shared';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { cn } from '@/lib/utils';
import { StatusPill, ToneBadge } from '../console/badges';

export { TICKET_STATUS_TONES, schoolStatus } from '@educard/shared';

/* --------------------------------- Avatars --------------------------------- */

const AVATAR_COLOURS = [
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-emerald-100 text-emerald-700',
];

/** Initials in a colour picked from the name, so a school or person keeps its colour everywhere. */
export function NameAvatar({ name, className }: Readonly<{ name: string; className?: string }>) {
  return (
    <span
      aria-hidden
      className={cn(
        'text-2xs flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-white',
        AVATAR_COLOURS[nameColourIndex(name, AVATAR_COLOURS.length)],
        className
      )}
    >
      {nameInitials(name)}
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
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('h-8 w-8 flex-shrink-0 rounded-full object-cover ring-1 ring-white', className)}
    />
  );
}

/* --------------------------------- Schools --------------------------------- */

export function SchoolStatusPill({
  school,
}: Readonly<{ school: Pick<PlatformOrganizationRow, 'approval_status' | 'is_active'> }>) {
  const { tone, label } = schoolStatus(school);
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

/* ---------------------------------- Staff ---------------------------------- */

export function StaffRoleBadge({ role, label }: Readonly<{ role: string; label: string }>) {
  return <ToneBadge tone={STAFF_ROLE_TONES[role] ?? 'blue'}>{label}</ToneBadge>;
}

/** Inactive / waiting for the invite to be used / active. */
export function StaffStatusPill({
  staff,
  inviteLabel,
}: Readonly<{ staff: EducardStaff; inviteLabel?: string }>) {
  const { tone, label } = staffStatus(staff, inviteLabel);
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

/* --------------------------------- Tickets --------------------------------- */

export function TicketStatusPill({ status, label }: Readonly<{ status: string; label?: string }>) {
  return (
    <StatusPill tone={TICKET_STATUS_TONES[status] ?? 'slate'}>
      {label ?? humanize(status)}
    </StatusPill>
  );
}

export function TicketTypeBadge({ type, label }: Readonly<{ type: string; label?: string }>) {
  return <ToneBadge tone={TICKET_TYPE_TONES[type] ?? 'slate'}>{label ?? humanize(type)}</ToneBadge>;
}
