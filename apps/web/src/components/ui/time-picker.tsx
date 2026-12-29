/**
 * Time picker that always shows 12-hour time with AM/PM ("09:30 AM"), whatever the
 * browser's own clock setting, like the mobile app. The value stays the API's 24-hour
 * "HH:mm" text ("" when empty); "HH:mm:ss" from the server is read too.
 */
import { useState } from 'react';
import { Clock } from 'lucide-react';
import { formatSlotTime } from '@educard/shared';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Shows the Clear button. */
  clearable?: boolean;
  minuteStep?: number;
  error?: boolean;
  className?: string;
  title?: string;
}

interface TimeParts {
  hour: number;
  minute: number;
  pm: boolean;
}

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
// What the columns start from before a time is picked, as on mobile.
const DEFAULT_PARTS: TimeParts = { hour: 9, minute: 0, pm: false };

const pad = (n: number) => String(n).padStart(2, '0');

function toParts(value: string): TimeParts | null {
  const [hours, minutes] = value ? value.split(':').map(Number) : [];
  if (hours === undefined || Number.isNaN(hours)) {
    return null;
  }
  return { hour: hours % 12 || 12, minute: minutes || 0, pm: hours >= 12 };
}

const toValue = ({ hour, minute, pm }: TimeParts) =>
  `${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`;

function Column<T>({
  label,
  options,
  selected,
  text,
  onPick,
}: Readonly<{
  label: string;
  options: T[];
  selected: T | undefined;
  text: (option: T) => string;
  onPick: (option: T) => void;
}>) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="text-muted-foreground mb-1 w-full text-center text-xs font-medium">
        {label}
      </legend>
      <div className="flex max-h-48 flex-col gap-0.5 overflow-y-auto pr-1">
        {options.map((option) => {
          const isSelected = option === selected;
          return (
            <button
              key={text(option)}
              type="button"
              aria-pressed={isSelected}
              ref={isSelected ? (node) => node?.scrollIntoView({ block: 'nearest' }) : undefined}
              onClick={() => onPick(option)}
              className={cn(
                'rounded-md px-3 py-1 text-sm transition-colors',
                isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
              )}
            >
              {text(option)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function TimePicker({
  value,
  onChange,
  id,
  placeholder = 'Select time',
  disabled = false,
  clearable = true,
  minuteStep = 1,
  error = false,
  className,
  title,
}: Readonly<TimePickerProps>) {
  const [open, setOpen] = useState(false);
  const parts = toParts(value);
  const current = parts ?? DEFAULT_PARTS;
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep);
  if (parts && !minutes.includes(parts.minute)) {
    minutes.push(parts.minute);
    minutes.sort((a, b) => a - b);
  }
  const pick = (change: Partial<TimeParts>) => onChange(toValue({ ...current, ...change }));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          title={title}
          aria-invalid={error || undefined}
          className={cn(
            'h-10 w-full justify-start gap-2 px-3 text-left font-normal',
            !parts && 'text-muted-foreground',
            error && 'border-red-500',
            className
          )}
        >
          <Clock className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
          <span className="truncate">{parts ? formatSlotTime(value) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="flex gap-2">
          <Column
            label="Hour"
            options={HOURS}
            selected={parts?.hour}
            text={pad}
            onPick={(hour) => pick({ hour })}
          />
          <Column
            label="Minute"
            options={minutes}
            selected={parts?.minute}
            text={pad}
            onPick={(minute) => pick({ minute })}
          />
          <Column
            label="AM/PM"
            options={[false, true]}
            selected={parts?.pm}
            text={(pm) => (pm ? 'PM' : 'AM')}
            onPick={(pm) => pick({ pm })}
          />
        </div>
        <div className="mt-3 flex justify-end gap-2 border-t pt-3">
          {clearable && parts && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              Clear
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default TimePicker;
