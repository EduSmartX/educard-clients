/**
 * Multi-Select Component
 * A simple multi-select component using checkboxes in a dropdown
 */

import * as React from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@radix-ui/react-scroll-area';

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  className?: string;
  disabled?: boolean;
  /** Show at most this many chips, then "+N more" (default: show all). */
  maxBadges?: number;
}

export function MultiSelect({
  options,
  value = [],
  onChange,
  placeholder = 'Select items...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No items found.',
  className,
  disabled,
  maxBadges,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const filteredOptions = React.useMemo(() => {
    if (!search) {
      return options;
    }
    return options.filter((option) => option.label.toLowerCase().includes(search.toLowerCase()));
  }, [options, search]);

  // Each shown chip keeps its own value: a selected value with no matching option shows no
  // chip, so matching labels to `value` by index would remove the wrong one.
  const selectedItems = React.useMemo(
    () =>
      value.flatMap((v) => {
        const label = options.find((o) => o.value === v)?.label;
        return label ? [{ value: v, label }] : [];
      }),
    [value, options]
  );

  const handleSelect = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const handleRemove = (optionValue: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== optionValue));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'h-auto min-h-10 w-full justify-between',
            !value.length && 'text-muted-foreground',
            className
          )}
          disabled={disabled}
          type="button"
        >
          <div className="flex flex-1 flex-wrap gap-1 text-left">
            {value.length > 0 ? (
              selectedItems.slice(0, maxBadges ?? selectedItems.length).map((item) => (
                <Badge key={item.value} variant="secondary" className="mr-1">
                  {item.label}
                  <button
                    type="button"
                    className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                    onClick={(e) => handleRemove(item.value, e)}
                    disabled={disabled}
                  >
                    <X className="h-3 w-3" />
                    <span className="sr-only">Remove {item.label}</span>
                  </button>
                </Badge>
              ))
            ) : (
              <span>{placeholder}</span>
            )}
            {maxBadges !== undefined && selectedItems.length > maxBadges && (
              <Badge variant="outline">+{selectedItems.length - maxBadges} more</Badge>
            )}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <div className="border-b p-2">
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8"
          />
        </div>
        <ScrollArea className="max-h-60 overflow-auto">
          <div className="p-2">
            {filteredOptions.length === 0 ? (
              <p className="text-muted-foreground py-2 text-center text-sm">{emptyMessage}</p>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  role="option" // NOSONAR - custom listbox row holding a checkbox; a native <option> only works inside <select>
                  aria-selected={value.includes(option.value)}
                  tabIndex={0}
                  className="hover:bg-muted flex cursor-pointer items-center space-x-2 rounded-sm px-2 py-1.5"
                  onClick={() => handleSelect(option.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelect(option.value);
                    }
                  }}
                >
                  <Checkbox
                    id={option.value}
                    checked={value.includes(option.value)}
                    onCheckedChange={() => handleSelect(option.value)}
                  />
                  <label
                    htmlFor={option.value}
                    className="flex-1 cursor-pointer text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {option.label}
                  </label>
                  {value.includes(option.value) && <Check className="text-primary h-4 w-4" />}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
