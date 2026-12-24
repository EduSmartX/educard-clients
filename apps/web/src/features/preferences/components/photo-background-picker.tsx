import { Check } from 'lucide-react';
import { PHOTO_BACKGROUND_HEX } from '@educard/shared';
import { cn } from '@/lib/utils';

const toLabel = (value: string) =>
  value.replaceAll('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());

/** ID-photo-shaped colour tiles, each showing a head-and-shoulders outline on that background. */
export function PhotoBackgroundPicker({
  id,
  label,
  options,
  value,
  onChange,
  disabled,
}: Readonly<{
  id: string;
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}>) {
  return (
    <div id={id} role="radiogroup" aria-label={label} className="flex flex-wrap gap-3">
      {options.map((option) => {
        const selected = option === value;
        const name = toLabel(option);
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={name}
            title={name}
            disabled={disabled}
            onClick={() => onChange(option)}
            className="group flex w-16 flex-col items-center gap-1.5 rounded-md focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              className={cn(
                'relative block aspect-[7/9] w-full overflow-hidden rounded-md border border-gray-200 transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-violet-400',
                selected
                  ? 'ring-2 ring-violet-600 ring-offset-2'
                  : 'group-hover:ring-2 group-hover:ring-gray-300'
              )}
              style={{ backgroundColor: PHOTO_BACKGROUND_HEX[option] ?? '#FFFFFF' }}
            >
              <svg viewBox="0 0 70 90" className="absolute inset-0 h-full w-full" aria-hidden>
                <path d="M6 90C6 69 19 61 35 61S64 69 64 90Z" fill="#475569" />
                <rect x="29" y="46" width="12" height="17" rx="5" fill="#B8A898" />
                <ellipse cx="35" cy="33" rx="13" ry="16" fill="#C4B5A5" />
              </svg>
              {selected && (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-violet-600 text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span
              className={cn(
                'text-center text-xs leading-tight',
                selected ? 'font-semibold text-gray-900' : 'text-gray-600'
              )}
            >
              {name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
