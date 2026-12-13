/**
 * The profile photo rules in a box that starts closed: only "Photo rules" shows until it
 * is clicked. Shown wherever a profile picture is added or changed (same list as the
 * mobile app); the server checks every rule when the photo is saved.
 */

import { PROFILE_PHOTO_RULES } from '@educard/shared';
import { CheckCircle2, ChevronDown, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PhotoRules({ className }: Readonly<{ className?: string }>) {
  return (
    <details className={cn('group rounded-lg border bg-white p-3', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden />
        <span className="flex-1">Photo rules</span>
        <ChevronDown
          className="text-muted-foreground h-4 w-4 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <p className="text-muted-foreground mt-2 text-xs">
        Every photo is checked against these rules when it is saved.
      </p>
      <ul className="mt-2 space-y-1.5">
        {PROFILE_PHOTO_RULES.map((rule) => (
          <li key={rule} className="text-muted-foreground flex gap-2 text-xs">
            <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden />
            {rule}
          </li>
        ))}
      </ul>
    </details>
  );
}
