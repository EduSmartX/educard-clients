/**
 * A searchable single-select in the console look (36px trigger, 12px text, 6px corners).
 *
 * Options can carry a second line, a coloured badge and a group heading, so long lists of
 * people or places stay easy to scan. Built on Popover + cmdk so typing filters reliably
 * and the list opens above dialogs.
 */
import { useId, useMemo, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Command as CommandPrimitive } from 'cmdk';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ToneBadge, type Tone } from './badges';
import { CONSOLE_INPUT } from './styles';

export interface ConsoleSearchOption {
  value: string;
  label: string;
  /** Muted second line: code, district, counts. Also searched. */
  description?: string;
  badge?: { label: string; tone: Tone };
  /** Shown before the label, e.g. initials or an icon. */
  leading?: ReactNode;
  /** Group heading; options keep their order within a group. */
  group?: string;
  /** Extra words to match when searching. */
  keywords?: string[];
  disabled?: boolean;
}

interface ConsoleSearchSelectProps {
  options: ConsoleSearchOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Icon shown at the start of the trigger. */
  icon?: ReactNode;
  className?: string;
  'aria-label'?: string;
}

const UNGROUPED = '';

export function ConsoleSearchSelect({
  options,
  value,
  onValueChange,
  placeholder = 'Choose…',
  searchPlaceholder = 'Search…',
  emptyText = 'Nothing matches.',
  disabled,
  icon,
  className,
  'aria-label': ariaLabel,
}: Readonly<ConsoleSearchSelectProps>) {
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const selected = options.find((option) => option.value === value);

  const groups = useMemo(() => {
    const map = new Map<string, ConsoleSearchOption[]>();
    for (const option of options) {
      const key = option.group ?? UNGROUPED;
      map.set(key, [...(map.get(key) ?? []), option]);
    }
    return [...map.entries()];
  }, [options]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          disabled={disabled}
          className={cn(
            CONSOLE_INPUT,
            'flex w-full items-center gap-2 text-left outline-none disabled:cursor-not-allowed disabled:opacity-50',
            open && 'border-teal-500 ring-2 ring-teal-500/10',
            className
          )}
        >
          {selected?.leading ?? (icon && <span className="shrink-0 text-slate-400">{icon}</span>)}
          <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
            <span className={cn('truncate', selected ? 'text-slate-900' : 'text-slate-400')}>
              {selected ? selected.label : placeholder}
            </span>
            {selected?.description && (
              <span className="text-3xs truncate text-slate-400">{selected.description}</span>
            )}
          </span>
          {selected?.badge && (
            <ToneBadge tone={selected.badge.tone}>{selected.badge.label}</ToneBadge>
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform',
              open && 'rotate-180'
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        id={listboxId}
        className="w-[var(--radix-popover-trigger-width)] min-w-[260px] overflow-hidden rounded-[8px] border-slate-200 p-0 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.25)]"
        align="start"
        sideOffset={4}
      >
        <Command
          className="rounded-none"
          filter={(itemValue, search, keywords) => {
            const haystack = `${itemValue} ${(keywords ?? []).join(' ')}`.toLowerCase();
            return haystack.includes(search.trim().toLowerCase()) ? 1 : 0;
          }}
        >
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <CommandPrimitive.Input
              placeholder={searchPlaceholder}
              className="h-9 w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
            />
          </div>
          <CommandList className="max-h-[260px]">
            <CommandEmpty className="text-2xs py-5 text-center text-slate-400">
              {emptyText}
            </CommandEmpty>
            {groups.map(([heading, items]) => (
              <CommandGroup
                key={heading || 'all'}
                heading={heading || undefined}
                className="[&_[cmdk-group-heading]]:text-3xs [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-slate-400 [&_[cmdk-group-heading]]:uppercase"
              >
                {items.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[option.label, option.description ?? '', ...(option.keywords ?? [])]}
                    disabled={option.disabled}
                    onSelect={() => {
                      onValueChange(option.value);
                      setOpen(false);
                    }}
                    className="gap-2 rounded-[6px] px-2 py-1.5 text-xs data-[selected=true]:bg-[#f6f3ff]"
                  >
                    {option.leading}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-800">
                        {option.label}
                      </span>
                      {option.description && (
                        <span className="text-3xs block truncate text-slate-500">
                          {option.description}
                        </span>
                      )}
                    </span>
                    {option.badge && (
                      <ToneBadge tone={option.badge.tone}>{option.badge.label}</ToneBadge>
                    )}
                    <Check
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 text-violet-600',
                        value === option.value ? 'opacity-100' : 'opacity-0'
                      )}
                      strokeWidth={2.5}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const AVATAR_TONES: Record<Tone, string> = {
  violet: 'bg-[#f3efff] text-violet-700',
  teal: 'bg-teal-50 text-teal-700',
  blue: 'bg-sky-50 text-sky-700',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  slate: 'bg-slate-100 text-slate-500',
};

/** Initials in a small tinted circle, for person options. */
export function OptionAvatar({ name, tone = 'violet' }: Readonly<{ name: string; tone?: Tone }>) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';
  return (
    <span
      className={cn(
        'text-3xs flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-semibold',
        AVATAR_TONES[tone]
      )}
    >
      {initials}
    </span>
  );
}
