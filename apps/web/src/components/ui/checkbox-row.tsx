/**
 * A checkbox with its label, where clicking anywhere on the row ticks or unticks it, for
 * every list where several items can be picked. `trailing` is shown at the row's end and
 * still toggles (a roll number, a count); `actions` sits outside the clickable part (an
 * input, a button), so using it does not toggle the box.
 */
import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface CheckboxRowProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: ReactNode;
  /** Second line under the label. */
  description?: ReactNode;
  trailing?: ReactNode;
  actions?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function CheckboxRow({
  checked,
  onCheckedChange,
  children,
  description,
  trailing,
  actions,
  disabled,
  className,
}: Readonly<CheckboxRowProps>) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md transition-colors',
        !disabled && 'hover:bg-muted',
        className
      )}
    >
      <label
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-sm',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        )}
      >
        <Checkbox
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => onCheckedChange(next === true)}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate leading-snug font-medium">{children}</span>
          {description && (
            <span className="text-muted-foreground block text-xs">{description}</span>
          )}
        </span>
        {trailing && <span className="text-muted-foreground shrink-0 text-xs">{trailing}</span>}
      </label>
      {actions}
    </div>
  );
}
