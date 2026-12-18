/**
 * Global search in a header: an inline box on wide screens, and below that a search
 * button that opens the same search full width in a dialog. Enter in either opens the
 * results page. Used by the school portal header (box from 1280px) and the EduCard
 * console top bar (box from 1024px).
 */
import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { SearchText, type SearchExperienceValue } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { GlobalSearch, type GlobalSearchHandle, type GlobalSearchProps } from './global-search';
import type { SearchPageOption } from './use-global-search';

/** Who is searching and which pages they have, as the layout knows it. */
export interface SearchContext {
  experience: SearchExperienceValue;
  userId: string | undefined;
  role: string | undefined;
  pages: SearchPageOption[];
  placeholder: string;
  isTeacher?: boolean;
}

/** Where the inline box replaces the button (Tailwind `lg` / `xl`). Literal classes so
 * Tailwind keeps them. */
const BREAKPOINTS = {
  lg: { query: '(min-width: 1024px)', box: 'hidden lg:block', button: 'lg:hidden' },
  xl: { query: '(min-width: 1280px)', box: 'hidden xl:block', button: 'xl:hidden' },
} as const;

type InlineBoxProps = Pick<
  GlobalSearchProps,
  'boxClassName' | 'inputClassName' | 'panelClassName' | 'trailing'
>;

interface HeaderSearchProps {
  search: SearchContext;
  /** Classes for the small-screen search button in this header tone. */
  iconButtonClassName: string;
  /** Classes added to the default inline box in this header tone. */
  boxClassName?: string;
  /** Replaces the default inline box's look (box, input, panel, trailing hint). */
  inlineBox?: InlineBoxProps;
  /** Width from which the inline box shows. Default `xl`. */
  breakpoint?: keyof typeof BREAKPOINTS;
  /** Classes for the inline box's wrapper (its width). */
  wrapperClassName?: string;
}

export function HeaderSearch({
  search,
  iconButtonClassName,
  boxClassName,
  inlineBox,
  breakpoint = 'xl',
  wrapperClassName,
}: Readonly<HeaderSearchProps>) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const dialogSearch = useRef<GlobalSearchHandle>(null);
  // Opened by ⌘K: where focus was, to return it there on close (the button gets it back
  // on its own when it opened the dialog).
  const focusBeforeShortcut = useRef<HTMLElement | null>(null);
  const sizes = BREAKPOINTS[breakpoint];

  // ⌘K / Ctrl+K on narrow screens opens the dialog (the inline box handles wide ones).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !globalThis.matchMedia(sizes.query).matches
      ) {
        event.preventDefault();
        focusBeforeShortcut.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setIsDialogOpen(true);
      }
    };
    globalThis.addEventListener('keydown', onKeyDown);
    return () => globalThis.removeEventListener('keydown', onKeyDown);
  }, [sizes.query]);

  return (
    <>
      <div className={cn(sizes.box, wrapperClassName)}>
        <GlobalSearch
          {...search}
          shortcut
          boxClassName={cn('h-11 w-72 rounded-xl px-4 transition-all 2xl:w-80', boxClassName)}
          inputClassName="text-sm"
          panelClassName="right-0 w-[min(36rem,calc(100vw-2rem))]"
          {...inlineBox}
        />
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={SearchText.SEARCH}
            className={cn(
              'h-11 w-11 rounded-xl transition-colors',
              sizes.button,
              iconButtonClassName
            )}
          >
            <Search className="h-5 w-5" strokeWidth={2} />
          </Button>
        </DialogTrigger>
        <DialogContent
          // Esc clears the typed text first, then closes.
          onEscapeKeyDown={(event) => {
            if (dialogSearch.current?.clearQuery()) {
              event.preventDefault();
            }
          }}
          onCloseAutoFocus={(event) => {
            const previous = focusBeforeShortcut.current;
            focusBeforeShortcut.current = null;
            if (previous?.isConnected) {
              event.preventDefault();
              previous.focus();
            }
          }}
          className="data-[state=open]:slide-in-from-top-4 top-4 max-w-2xl translate-y-0 gap-0 p-3 pt-12 sm:p-4 sm:pt-12"
        >
          <DialogTitle className="sr-only">{SearchText.SEARCH}</DialogTitle>
          <GlobalSearch
            {...search}
            ref={dialogSearch}
            inline
            onNavigate={() => setIsDialogOpen(false)}
            boxClassName="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-violet-300 focus-within:bg-white"
            inputClassName="text-base sm:text-sm"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
