/**
 * Console versions of the shared form controls: the same components with console sizing
 * (32-36px controls, 11-12px text, 6px corners) so editor pages match the list pages.
 */
import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectTrigger } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  CONSOLE_INPUT,
  CONSOLE_LABEL,
  CONSOLE_PRIMARY_BUTTON,
  CONSOLE_SECONDARY_BUTTON,
  CONSOLE_TEXTAREA,
} from './styles';

export const ConsoleInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentPropsWithoutRef<typeof Input>
>(({ className, ...props }, ref) => (
  <Input ref={ref} className={cn(CONSOLE_INPUT, 'w-full', className)} {...props} />
));
ConsoleInput.displayName = 'ConsoleInput';

export const ConsoleTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentPropsWithoutRef<typeof Textarea>
>(({ className, ...props }, ref) => (
  <Textarea ref={ref} className={cn(CONSOLE_TEXTAREA, className)} {...props} />
));
ConsoleTextarea.displayName = 'ConsoleTextarea';

export const ConsoleLabel = React.forwardRef<
  HTMLLabelElement,
  React.ComponentPropsWithoutRef<typeof Label>
>(({ className, ...props }, ref) => (
  <Label ref={ref} className={cn(CONSOLE_LABEL, className)} {...props} />
));
ConsoleLabel.displayName = 'ConsoleLabel';

export const ConsoleSelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof SelectTrigger>
>(({ className, ...props }, ref) => (
  <SelectTrigger
    ref={ref}
    className={cn(CONSOLE_INPUT, 'focus:ring-offset-0 [&>svg]:h-3.5 [&>svg]:w-3.5', className)}
    {...props}
  />
));
ConsoleSelectTrigger.displayName = 'ConsoleSelectTrigger';

interface ConsoleFieldProps {
  label: string;
  htmlFor?: string;
  /** Adds a red asterisk after the label. */
  required?: boolean;
  /** Grey help lines under the control (hidden while there is an error). */
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/** Label, control, help text and error: one form field on console editor pages. */
export function ConsoleField({
  label,
  htmlFor,
  required,
  hint,
  error,
  className,
  children,
}: Readonly<ConsoleFieldProps>) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <ConsoleLabel htmlFor={htmlFor}>
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </ConsoleLabel>
      {children}
      {hint && !error && <div className="text-3xs space-y-0.5 text-slate-500">{hint}</div>}
      {error && <p className="text-3xs text-rose-600">{error}</p>}
    </div>
  );
}

// Button variants mapped onto the console look; sizes collapse to the 32px console height.
const VARIANT_CLASSES: Partial<Record<NonNullable<ButtonProps['variant']>, string>> = {
  default: CONSOLE_PRIMARY_BUTTON,
  brand: CONSOLE_PRIMARY_BUTTON,
  success: CONSOLE_PRIMARY_BUTTON,
  outline: CONSOLE_SECONDARY_BUTTON,
  brandOutline: CONSOLE_SECONDARY_BUTTON,
  secondary: CONSOLE_SECONDARY_BUTTON,
  destructive: `${CONSOLE_SECONDARY_BUTTON} border-rose-200 text-rose-600 hover:bg-rose-50`,
  ghost:
    'h-8 gap-1.5 rounded-[6px] px-2.5 text-2xs font-medium text-slate-600 shadow-none hover:bg-[#f6f3ff] hover:text-violet-700 active:scale-100 [&_svg]:size-3.5',
};

const ICON_SIZE = 'h-7 w-7 px-0 [&_svg]:size-3.5';

export const ConsoleButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size, ...props }, ref) => (
    <Button
      ref={ref}
      variant={variant}
      size={size === 'icon' ? 'icon' : 'sm'}
      className={cn(VARIANT_CLASSES[variant ?? 'default'], size === 'icon' && ICON_SIZE, className)}
      {...props}
    />
  )
);
ConsoleButton.displayName = 'ConsoleButton';
