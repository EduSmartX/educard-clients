/**
 * Global search box with its dropdown, inline on wide screens and in a dialog on narrow
 * ones (see `HeaderSearch`). ⌘K / Ctrl+K focuses it; typing lists matching pages with
 * no API call; Enter opens the results page (or the page picked with ↑/↓); Esc clears,
 * then closes.
 */
import {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { SEARCH_MAX_LENGTH, SearchText } from '@educard/shared';
import { cn } from '@/lib/utils';
import { isSubmitEntry, optionId, SearchPanel, selectableEntries } from './search-panel';
import { useSearchBox, type SearchEntry, type SearchPageOption } from './use-global-search';

export interface GlobalSearchProps {
  userId: string | undefined;
  pages: SearchPageOption[];
  placeholder: string;
  /** Classes for the box (border, background, height) in its header. */
  boxClassName?: string;
  inputClassName?: string;
  /** Classes for the floating panel (position, width). Ignored when `inline`. */
  panelClassName?: string;
  /** Panel flows under the box instead of floating (dialog on small screens). */
  inline?: boolean;
  /** Lets a dialog clear the typed text on Esc before it closes. */
  ref?: Ref<GlobalSearchHandle>;
  /** Listen for ⌘K / Ctrl+K. Only one search on the page should. */
  shortcut?: boolean;
  /** Shown at the end of the box, e.g. a ⌘K hint. */
  trailing?: ReactNode;
  /** Called after a row opens (closes a dialog). */
  onNavigate?: () => void;
}

export interface GlobalSearchHandle {
  /** Clear the typed text; false when there was none. */
  clearQuery: () => boolean;
}

export function GlobalSearch({
  userId,
  pages,
  placeholder,
  boxClassName,
  inputClassName,
  panelClassName,
  inline = false,
  ref,
  shortcut = false,
  trailing,
  onNavigate,
}: Readonly<GlobalSearchProps>) {
  const navigate = useNavigate();
  const listId = useId();
  const liveId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(inline);
  const [activeKey, setActiveKey] = useState<string>();
  const state = useSearchBox({ userId, pages });

  useImperativeHandle(
    ref,
    () => ({
      clearQuery: () => {
        if (!state.query) {
          return false;
        }
        state.reset();
        setActiveKey(undefined);
        return true;
      },
    }),
    [state]
  );

  const entries = useMemo(() => selectableEntries(state), [state]);
  const active = entries.find((entry) => entry.key === activeKey) ?? entries[0];

  useEffect(() => {
    if (!shortcut) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    globalThis.addEventListener('keydown', onKeyDown);
    return () => globalThis.removeEventListener('keydown', onKeyDown);
  }, [shortcut]);

  const close = () => {
    if (!inline) {
      setIsOpen(false);
    }
    setActiveKey(undefined);
  };

  const open = (entry: SearchEntry) => {
    if (!isSubmitEntry(entry)) {
      state.remember(entry);
    }
    state.reset();
    close();
    inputRef.current?.blur();
    navigate(entry.path);
    onNavigate?.();
  };

  const move = (step: number) => {
    if (entries.length === 0) {
      return;
    }
    const index = active ? entries.indexOf(active) : -1;
    const next = entries[(index + step + entries.length) % entries.length];
    setActiveKey(next.key);
    document.getElementById(optionId(listId, next))?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setIsOpen(true);
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Enter':
        if (active) {
          event.preventDefault();
          open(active);
        }
        break;
      case 'Escape':
        if (state.query) {
          state.reset();
        } else {
          close();
          inputRef.current?.blur();
          onNavigate?.();
        }
        break;
      default:
    }
  };

  const showPanel = isOpen && (inline || !!state.query.trim() || state.recentEntries.length > 0);

  return (
    <div className={cn('relative', inline && 'flex flex-col gap-3')}>
      <label className={cn('flex items-center gap-2', boxClassName)}>
        <Search className="h-4 w-4 flex-shrink-0 text-slate-400" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="search"
          aria-label={SearchText.SEARCH}
          aria-controls={listId}
          aria-describedby={liveId}
          autoComplete="off"
          spellCheck={false}
          maxLength={SEARCH_MAX_LENGTH}
          placeholder={placeholder}
          value={state.query}
          onChange={(event) => {
            state.setQuery(event.target.value);
            setActiveKey(undefined);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
          className={cn(
            'h-full w-full min-w-0 border-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-400',
            inputClassName
          )}
        />
        {state.query ? (
          <button
            type="button"
            aria-label={SearchText.CLEAR}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => state.reset()}
            className="grid h-5 w-5 flex-shrink-0 place-items-center rounded text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        ) : (
          trailing
        )}
      </label>

      {/* Reads out the row ↑/↓ moved to, as focus stays in the box. */}
      <span id={liveId} className="sr-only" aria-live="polite">
        {showPanel && activeKey ? active?.title : ''}
      </span>

      {showPanel && (
        <SearchPanel
          state={state}
          listId={listId}
          activeKey={active?.key}
          onHover={(entry) => setActiveKey(entry.key)}
          onOpen={open}
          className={cn(
            inline ? 'border-0' : 'absolute top-full z-50 mt-2 shadow-xl',
            !inline && panelClassName
          )}
        />
      )}
    </div>
  );
}
