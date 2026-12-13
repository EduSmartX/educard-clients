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
  const rules = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.test(password),
  }));
  if (confirmPassword !== undefined) {
    rules.push({
      id: 'match',
      label: 'Passwords match',
      met: password.length > 0 && password === confirmPassword,
    });
  }
  const metCount = rules.filter((rule) => rule.met).length;

  return (
    <div className={cn('rounded-lg border bg-gray-50 p-3', className)}>
      <p className="mb-2 text-xs font-semibold text-gray-700">Your password needs</p>
      <ul className="space-y-1">
        {rules.map((rule) => (
          <RuleLine key={rule.id} met={rule.met} label={rule.label} />
        ))}
      </ul>
      {/* Read out progress while the person keeps typing in the password field. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {password ? `${metCount} of ${rules.length} password rules met.` : ''}
      </p>
    </div>
  );
}
