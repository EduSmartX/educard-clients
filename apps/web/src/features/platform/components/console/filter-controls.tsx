/**
 * The console's filter bar controls, all 32px tall with 11px text: search box,
 * dropdown filter, Grid / List buttons and a compact switch.
 */
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { Search, type LucideIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const CONTROL =
  'h-8 rounded-[6px] border border-slate-200 bg-white text-2xs text-slate-700 shadow-none';

interface SearchFieldProps {
  placeholder: string;
  defaultValue?: string;
  onSearch: (value: string) => void;
  className?: string;
}

/** Uncontrolled search box; debounce in the caller (useDebouncedCallback). */
export function SearchField({
  placeholder,
  defaultValue,
  onSearch,
  className,
}: Readonly<SearchFieldProps>) {
  return (
    <label
      className={cn(
        CONTROL,
        'flex w-full items-center gap-[7px] px-[9px] text-slate-400 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/10 sm:w-[236px]',
        className
      )}
    >
      <Search className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        defaultValue={defaultValue}
        onChange={(event) => onSearch(event.target.value)}
        className="text-2xs h-full w-full min-w-0 border-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

// Radix Select items cannot have an empty value, so "no filter" uses a sentinel.
const ALL = '__all__';

interface FilterSelectProps {
  /** Shown when nothing is picked: "All Categories", "Status: All". */
  allLabel: string;
  options: readonly FilterOption[];
  value: string;
  onChange: (value: string) => void;
  icon?: LucideIcon;
  className?: string;
}

/** A compact dropdown filter; an empty value means "all". */
export function FilterSelect({
  allLabel,
  options,
  value,
  onChange,
  icon: Icon,
  className,
}: Readonly<FilterSelectProps>) {
  return (
    <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
      <SelectTrigger
        aria-label={allLabel}
        className={cn(
          CONTROL,
          'w-full gap-1.5 px-2.5 whitespace-nowrap focus:ring-2 focus:ring-teal-500/10 focus:ring-offset-0 sm:w-auto sm:min-w-[130px] [&>svg]:h-3.5 [&>svg]:w-3.5',
          value && 'border-violet-200 bg-[#f3efff] text-violet-700',
          className
        )}
      >
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden />}
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL} className="text-xs">
          {allLabel}
        </SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="text-xs">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface SegmentedToggleProps<T extends string> {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** "Grid" / "List" buttons switching between views of the same data. */
export function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: Readonly<SegmentedToggleProps<T>>) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-[9px]">
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
        const selected = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(optionValue)}
            className={cn(
              CONTROL,
              'inline-flex items-center gap-1.5 px-3 font-medium transition-colors',
              selected
                ? 'border-violet-200 bg-[#f3efff] text-violet-700'
                : 'hover:bg-slate-50 hover:text-slate-900'
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {optionLabel}
          </button>
        );
      })}
    </div>
  );
}

interface LabeledSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

/** "Show inactive / hidden": a compact switch with its label. */
export function LabeledSwitch({
  id,
  label,
  checked,
  onChange,
  className,
}: Readonly<LabeledSwitchProps>) {
  return (
    <div className={cn('flex items-center gap-[7px]', className)}>
      <SwitchPrimitives.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="inline-flex h-4 w-7 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-1 focus-visible:outline-none data-[state=checked]:bg-teal-600 data-[state=unchecked]:bg-slate-200"
      >
        <SwitchPrimitives.Thumb className="block h-3 w-3 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-3 data-[state=unchecked]:translate-x-0" />
      </SwitchPrimitives.Root>
      <label htmlFor={id} className="text-2xs cursor-pointer whitespace-nowrap text-slate-600">
        {label}
      </label>
    </div>
  );
}
