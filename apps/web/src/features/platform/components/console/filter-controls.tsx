/**
 * The console's filter bar controls, all 32px tall with 11px text: search box,
 * dropdown filter, "Filters" pop-over, state / city pair, Grid / List buttons and a
 * compact switch.
 */
import { useMemo, type ReactNode } from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { Search, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { useSearchInput, type PlatformLocation } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ConsoleSearchSelect } from './search-select';
import { CONSOLE_SECONDARY_BUTTON } from './styles';

const CONTROL =
  'h-8 rounded-[6px] border border-slate-200 bg-white text-2xs text-slate-700 shadow-none';

interface SearchFieldProps {
  placeholder: string;
  /** The search in effect (useListFilters().search / useLocalList().search). */
  value: string;
  onSearch: (value: string) => void;
  className?: string;
}

/**
 * The console's search box: searches SEARCH_DEBOUNCE_MS after typing stops, or at once
 * on Enter (Escape clears it). Same behaviour as SearchInput, in the 32px console look.
 */
export function SearchField({
  placeholder,
  value,
  onSearch,
  className,
}: Readonly<SearchFieldProps>) {
  const { text, setText, submit, clear } = useSearchInput(value, onSearch);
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
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            submit();
          } else if (event.key === 'Escape') {
            clear();
          }
        }}
        className="text-2xs h-full w-full min-w-0 border-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

// The picker's options need a value, so "no filter" uses a sentinel.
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

/**
 * A compact dropdown filter; an empty value means "all". Typing filters the list, so long
 * lists (schools' states, cities, agents, modules) stay usable as they grow.
 */
export function FilterSelect({
  allLabel,
  options,
  value,
  onChange,
  icon: Icon,
  className,
}: Readonly<FilterSelectProps>) {
  const choices = useMemo(() => [{ value: ALL, label: allLabel }, ...options], [allLabel, options]);
  return (
    <ConsoleSearchSelect
      options={choices}
      value={value || ALL}
      onValueChange={(next) => onChange(next === ALL ? '' : next)}
      aria-label={allLabel}
      icon={Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      className={cn(
        CONTROL,
        'gap-1.5 whitespace-nowrap sm:w-auto sm:min-w-[130px]',
        value && 'border-violet-200 bg-[#f3efff] [&_span]:text-violet-700',
        className
      )}
    />
  );
}

interface MoreFiltersProps {
  /** How many of the filters inside are set; shown on the button. */
  count: number;
  onClear: () => void;
  children: ReactNode;
}

/** "Filters (2)": the less used filters, kept in a pop-over to leave the bar to the common ones. */
export function MoreFilters({ count, onClear, children }: Readonly<MoreFiltersProps>) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(CONSOLE_SECONDARY_BUTTON, count && 'border-violet-300 text-violet-700')}
        >
          <SlidersHorizontal aria-hidden />
          Filters{count ? ` (${count})` : ''}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 space-y-3 rounded-xl p-4">
        {children}
        {count > 0 && (
          <Button variant="ghost" size="sm" className="w-full text-slate-600" onClick={onClear}>
            Clear these filters
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface LocationFiltersProps {
  locations: PlatformLocation[];
  state: string;
  city: string;
  /** A new state clears the city. */
  onChange: (value: { state: string; city: string }) => void;
}

/** State and city dropdowns; the cities follow the chosen state. */
export function LocationFilters({
  locations,
  state,
  city,
  onChange,
}: Readonly<LocationFiltersProps>) {
  const cities = useMemo(() => {
    const chosen = locations.find((location) => location.state === state);
    const all = chosen ? chosen.cities : locations.flatMap((location) => location.cities);
    return [...new Set(all)].sort((a, b) => a.localeCompare(b));
  }, [locations, state]);

  return (
    <>
      <FilterSelect
        className="w-full"
        allLabel="All states"
        options={locations.map((location) => ({ value: location.state, label: location.state }))}
        value={state}
        onChange={(value) => onChange({ state: value, city: '' })}
      />
      <FilterSelect
        className="w-full"
        allLabel="All cities"
        options={cities.map((name) => ({ value: name, label: name }))}
        value={city}
        onChange={(value) => onChange({ state, city: value })}
      />
    </>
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
    <fieldset className="flex items-center gap-[9px]">
      <legend className="sr-only">{label}</legend>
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
    </fieldset>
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
