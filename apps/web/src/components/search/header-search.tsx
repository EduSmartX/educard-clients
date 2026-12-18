/**
 * Global search in the school portal header: an inline box from 1280px up, and below
 * that a search button that opens the same search full width in a dialog. Enter in
 * either opens the results page.
 */
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { SearchText, type SearchExperienceValue } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { GlobalSearch } from './global-search';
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

/** Tailwind's `xl` breakpoint, where the inline box appears. */
const WIDE_QUERY = '(min-width: 1280px)';

interface HeaderSearchProps {
  search: SearchContext;
  /** Classes for the inline box in this header tone. */
  boxClassName: string;
  /** Classes for the small-screen search button in this header tone. */
  iconButtonClassName: string;
}

export function HeaderSearch({
  search,
  boxClassName,
  iconButtonClassName,
}: Readonly<HeaderSearchProps>) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // ⌘K / Ctrl+K on narrow screens opens the dialog (the inline box handles wide ones).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !globalThis.matchMedia(WIDE_QUERY).matches
      ) {
        event.preventDefault();
        setIsDialogOpen(true);
      }
    };
    globalThis.addEventListener('keydown', onKeyDown);
    return () => globalThis.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <div className="hidden xl:block">
        <GlobalSearch
          {...search}
          shortcut
          boxClassName={cn('h-11 w-72 rounded-xl px-4 transition-all 2xl:w-80', boxClassName)}
          inputClassName="text-sm"
          panelClassName="right-0 w-[min(36rem,calc(100vw-2rem))]"
        />
      </div>

      <Button
        variant="ghost"
        size="icon"
        aria-label={SearchText.SEARCH}
        onClick={() => setIsDialogOpen(true)}
        className={cn('h-11 w-11 rounded-xl transition-colors xl:hidden', iconButtonClassName)}
      >
        <Search className="h-5 w-5" strokeWidth={2} />
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="data-[state=open]:slide-in-from-top-4 top-4 max-w-2xl translate-y-0 gap-0 p-3 pt-12 sm:p-4 sm:pt-12">
          <DialogTitle className="sr-only">{SearchText.SEARCH}</DialogTitle>
          <GlobalSearch
            {...search}
            inline
            autoFocus
            onNavigate={() => setIsDialogOpen(false)}
            boxClassName="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-violet-300 focus-within:bg-white"
            inputClassName="text-base sm:text-sm"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
