/**
 * The search box for every list and filter: searches 300ms after typing stops
 * (SEARCH_DEBOUNCE_MS), or at once on Enter and when cleared.
 *
 * `value` is the search in effect (URL param, state); `onSearch` gets the trimmed text
 * when it should take effect, so a page re-queries once per pause, not per keystroke.
 */
import type { KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { useSearchInput } from '@educard/shared';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const ENTER_KEY = 'Enter';
const ESCAPE_KEY = 'Escape';

export interface SearchInputProps {
  value: string;
  onSearch: (query: string) => void;
  placeholder?: string;
  /** Wrapper (width, flex). */
  className?: string;
  /** The text box itself (height, text size). */
  inputClassName?: string;
  'aria-label'?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function SearchInput({
  value,
  onSearch,
  placeholder = 'Search...',
  className,
  inputClassName,
  'aria-label': ariaLabel,
  autoFocus,
  disabled,
}: Readonly<SearchInputProps>) {
  const { text, setText, submit, clear } = useSearchInput(value, onSearch);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === ENTER_KEY) {
      event.preventDefault();
      submit();
    } else if (event.key === ESCAPE_KEY && text) {
      clear();
    }
  };

  return (
    <div className={cn('relative', className)}>
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
        aria-hidden
      />
      <Input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        className={cn('pr-9 pl-10 [&::-webkit-search-cancel-button]:hidden', inputClassName)}
      />
      {text && !disabled && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
