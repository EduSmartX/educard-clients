/**
 * The password rules as a checklist that ticks off while the person types. Used on
 * every form where a new password is chosen; the server checks the same rules.
 */

import { PASSWORD_RULES } from '@educard/shared';
import { CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PasswordRulesProps {
  password: string;
  /** When given, a "Passwords match" line is added. */
  confirmPassword?: string;
  className?: string;
}

function RuleLine({ met, label }: Readonly<{ met: boolean; label: string }>) {
  const Icon = met ? CheckCircle2 : Circle;
  return (
    <li
      className={cn(
        'flex items-center gap-2 text-xs',
        met ? 'text-emerald-700' : 'text-muted-foreground'
      )}
    >
      <Icon
        aria-hidden
        className={cn('h-3.5 w-3.5 shrink-0', met ? 'text-emerald-600' : 'text-gray-300')}
      />
      {label}
      <span className="sr-only">{met ? ' (met)' : ' (not met)'}</span>
    </li>
  );
}

export function PasswordRules({
  password,
  confirmPassword,
  className,
}: Readonly<PasswordRulesProps>) {
  return (
    <div className={cn('rounded-lg border bg-gray-50 p-3', className)}>
      <p className="mb-2 text-xs font-semibold text-gray-700">Your password needs</p>
      <ul className="space-y-1">
        {PASSWORD_RULES.map((rule) => (
          <RuleLine key={rule.id} met={rule.test(password)} label={rule.label} />
        ))}
        {confirmPassword === undefined ? null : (
          <RuleLine
            met={password.length > 0 && password === confirmPassword}
            label="Passwords match"
          />
        )}
      </ul>
    </div>
  );
}
