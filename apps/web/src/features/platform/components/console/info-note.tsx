import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A quiet blue note under a list ("Deleting hides ..."). */
export function InfoNote({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <p
      className={cn(
        'text-2xs flex items-start gap-2 rounded-[6px] border border-blue-200 bg-blue-50 px-3 py-2 text-[#31577c]',
        className
      )}
    >
      <Info className="mt-px h-3 w-3 flex-shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
