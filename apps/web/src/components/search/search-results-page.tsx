/**
 * Global search results (`/search?q=…&tab=…`), opened by Enter in the header box, with
 * filters for similar spellings and a created-or-updated date range.
 * The box here searches on Enter or the Search button, or once typing pauses for
 * SEARCH_TYPING_PAUSE_MS: one request per search and tab. "All" shows each module's best
 * matches with "View all" into its tab; a tab shows up to SEARCH_TAB_LIMIT. Every result
 * links to its detail page, and its action chips to related screens.
 */
import { useEffect, useRef } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import {
  normaliseSearchQuery,
  SEARCH_MAX_LENGTH,
  SEARCH_MODULE_LABELS,
  SEARCH_TYPING_PAUSE_MS,
  SearchExperience,
  SearchText,
  useSearchInput,
  type SearchFilters,
} from '@educard/shared';
import { cn } from '@/lib/utils';
import type { SearchContext } from './header-search';
import { SearchFiltersBar } from './search-filters';
import { entryIcon } from './search-panel';
import {
  ALL_TAB,
  readSearchFilters,
  rememberSearchEntry,
  SearchParams,
  usePageEntries,
  useSearchResults,
  writeSearchFilters,
  type SearchEntry,
  type SearchSection,
} from './use-global-search';

function Message({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

function ResultRow({
  entry,
  onOpen,
}: Readonly<{ entry: SearchEntry; onOpen: (entry: SearchEntry) => void }>) {
  const Icon = entryIcon(entry);
  return (
    <li className="group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
      <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 group-hover:bg-white">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <Link to={entry.path} onClick={() => onOpen(entry)} className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-violet-700">
          {entry.title}
        </span>
        {entry.subtitle && (
          <span className="block truncate text-xs text-slate-500">{entry.subtitle}</span>
        )}
      </Link>
      {entry.actions.length > 0 && (
        <span className="hidden flex-shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
          {entry.actions.map((item) => (
            <Link
              key={item.key}
              to={item.path}
              onClick={() => onOpen(entry)}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            >
              {item.label}
            </Link>
          ))}
        </span>
      )}
    </li>
  );
}

function SectionCard({
  title,
  entries,
  onOpen,
  footer,
}: Readonly<{
  title: string;
  entries: SearchEntry[];
  onOpen: (entry: SearchEntry) => void;
  footer?: React.ReactNode;
}>) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</h2>
        {footer}
      </div>
      <ul>
        {entries.map((entry) => (
          <ResultRow key={entry.key} entry={entry} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

/**
 * Roles without search (school staff, for now) get no request and an "unavailable" note.
 * It searches at once on Enter / Search, else after a pause in typing, in the open tab;
 * typing replaces the history entry, so Back skips the in-between searches, and a new `q`
 * from the header box shows in the box. Opened with no search yet (e.g. from a link), it
 * puts the cursor in the box once. An empty result says why: outside the chosen dates, or
 * outside the recent days.
 */
export default function SearchResultsPage() {
  const search = useOutletContext<SearchContext | undefined>();
  const [params, setParams] = useSearchParams();
  const q = normaliseSearchQuery(params.get(SearchParams.QUERY) ?? '');
  const tab = params.get(SearchParams.TAB) ?? ALL_TAB;
  const filters = readSearchFilters(params);

  const results = useSearchResults({
    experience: search?.experience ?? SearchExperience.SCHOOL,
    userId: search?.userId,
    role: search?.role,
    q: search ? q : '',
    tab,
    filters,
  });
  const pageEntries = usePageEntries(search?.pages ?? [], q);

  // A new search or tab keeps the filters; changing a filter keeps the search and tab.
  const go = (
    text: string,
    nextTab: string = ALL_TAB,
    replace = false,
    nextFilters: SearchFilters = filters
  ) => {
    const next = new URLSearchParams({ [SearchParams.QUERY]: normaliseSearchQuery(text) });
    if (nextTab !== ALL_TAB) {
      next.set(SearchParams.TAB, nextTab);
    }
    setParams(writeSearchFilters(next, nextFilters), { replace });
  };
  const open = (entry: SearchEntry) => rememberSearchEntry(search?.userId, entry);

  const draft = useSearchInput(q, (text) => go(text, tab, true), SEARCH_TYPING_PAUSE_MS);

  const inputRef = useRef<HTMLInputElement>(null);
  const openedEmpty = useRef(!q);
  useEffect(() => {
    if (openedEmpty.current) {
      inputRef.current?.focus();
    }
  }, []);

  const isAll = tab === ALL_TAB;
  const showPages = isAll && pageEntries.length > 0;
  const nothingFound =
    results.canSearch &&
    !results.isLoading &&
    !results.isError &&
    !results.unavailable &&
    results.sections.length === 0 &&
    !showPages;

  const sectionFooter = (section: SearchSection) => {
    if (!section.hasMore) {
      return undefined;
    }
    return isAll ? (
      <button
        type="button"
        onClick={() => go(q, section.key)}
        className="flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
      >
        {SearchText.VIEW_ALL} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </button>
    ) : (
      <span className="text-xs text-slate-400">{SearchText.MORE_IN_TAB}</span>
    );
  };

  const emptyNotice = results.dated ? SearchText.NO_RESULTS_IN_RANGE : results.noRecentNotice;
  let status: React.ReactNode = null;
  if (!search) {
    status = <Message>{SearchText.UNAVAILABLE}</Message>;
  } else if (!q) {
    status = <Message>{SearchText.START}</Message>;
  } else if (!results.canSearch) {
    status = <Message>{SearchText.TYPE_MORE}</Message>;
  } else if (results.unavailable) {
    status = <Message>{SearchText.UNAVAILABLE}</Message>;
  } else if (results.isLoading && results.sections.length === 0) {
    status = (
      <Message>
        <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" aria-hidden />
        {SearchText.SEARCHING}
      </Message>
    );
  } else if (results.isError) {
    status = (
      <Message>
        {SearchText.ERROR}{' '}
        <button
          type="button"
          onClick={() => results.retry()}
          className="font-medium text-violet-700 hover:underline"
        >
          {SearchText.RETRY}
        </button>
      </Message>
    );
  } else if (nothingFound) {
    status = (
      <Message>
        {search?.isTeacher ? SearchText.NO_RESULTS_TEACHER : SearchText.NO_RESULTS}
        {emptyNotice && <span className="mt-1 block text-xs text-slate-400">{emptyNotice}</span>}
      </Message>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-1 py-2 sm:px-2">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold text-slate-900">{SearchText.RESULTS_TITLE}</h1>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            draft.submit();
          }}
          className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 shadow-sm focus-within:border-violet-300 focus-within:ring-2 focus-within:ring-violet-500/10"
        >
          <Search className="h-4 w-4 flex-shrink-0 text-slate-400" aria-hidden />
          <input
            type="search"
            enterKeyHint="search"
            aria-label={SearchText.SEARCH}
            autoComplete="off"
            spellCheck={false}
            maxLength={SEARCH_MAX_LENGTH}
            ref={inputRef}
            placeholder={search?.placeholder}
            value={draft.text}
            onChange={(event) => draft.setText(event.target.value)}
            className="h-full w-full min-w-0 border-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="flex-shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            {SearchText.SEARCH}
          </button>
        </form>
        {search && (
          <SearchFiltersBar
            filters={filters}
            rangeInvalid={results.rangeInvalid}
            onChange={(next) => go(q, tab, true, next)}
          />
        )}
        {q && (
          <p className="text-sm text-slate-500">
            {SearchText.RESULTS_FOR} <span className="font-semibold text-slate-800">"{q}"</span>
          </p>
        )}
      </div>

      {results.canSearch && results.modules.length > 1 && (
        <nav className="flex flex-wrap gap-1.5" aria-label={SearchText.RESULTS_TITLE}>
          {[ALL_TAB, ...results.modules].map((module) => (
            <button
              key={module}
              type="button"
              aria-current={tab === module ? 'page' : undefined}
              onClick={() => go(q, module)}
              className={cn(
                'flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium',
                tab === module
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              )}
            >
              {module === ALL_TAB ? SearchText.ALL : (SEARCH_MODULE_LABELS[module] ?? module)}
            </button>
          ))}
        </nav>
      )}

      {showPages && <SectionCard title={SearchText.PAGES} entries={pageEntries} onOpen={open} />}
      {results.sections.map((section) => (
        <SectionCard
          key={section.key}
          title={section.label}
          entries={section.entries}
          onOpen={open}
          footer={sectionFooter(section)}
        />
      ))}
      {status}
    </div>
  );
}
