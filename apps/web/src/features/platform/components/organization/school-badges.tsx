import type { PlatformOrganizationRow } from '@educard/shared';
import { cn } from '@/lib/utils';
import { StatusPill, type Tone } from '../console';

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

/** Initials in a colour picked from the name, so a school keeps its colour everywhere. */
export function SchoolAvatar({ name, className }: Readonly<{ name: string; className?: string }>) {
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
