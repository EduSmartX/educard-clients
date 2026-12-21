/**
 * The dropdown under the global search box. With text: a first row that searches
 * records on the results page (what Enter does), then the user's matching pages. Empty:
 * the items opened recently. Rows are buttons; the box keeps focus and moves the
 * highlighted row with ↑/↓ (announced through the box's live region). No API call is
 * made here.
 */
import type { ComponentType } from 'react';
import {
  BadgeCheck,
  BookMarked,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  CornerDownLeft,
  Database,
  FileText,
  GraduationCap,
  History,
  Megaphone,
  MessageSquare,
  MessageSquareWarning,
  Package,
  Receipt,
  School,
  Search,
  ShoppingCart,
  Tag,
  UserCog,
  Users,
  type LucideProps,
} from 'lucide-react';
import { normaliseSearchQuery, SearchItemTypes as Types, SearchText } from '@educard/shared';
import { cn } from '@/lib/utils';
import { searchResultsPath, type SearchBoxState, type SearchEntry } from './use-global-search';

const TYPE_ICONS: Record<string, ComponentType<LucideProps>> = {
  [Types.STUDENT]: GraduationCap,
  [Types.TEACHER]: Users,
  [Types.CLASS]: School,
  [Types.HOMEWORK]: BookMarked,
  [Types.EXAM]: ClipboardList,
  [Types.EXAM_SESSION]: ClipboardList,
  [Types.FEE_RECEIPT]: Receipt,
  [Types.LEAVE_REQUEST]: CalendarDays,
  [Types.LEAVE_BALANCE]: CalendarCheck,
  [Types.ANNOUNCEMENT]: Megaphone,
  [Types.COMPLAINT]: MessageSquareWarning,
  [Types.CART_ITEM]: ShoppingCart,
  [Types.SCHOOL]: Building2,
  [Types.SCHOOL_ADMIN]: UserCog,
  [Types.STAFF]: BadgeCheck,
  [Types.TICKET]: MessageSquare,
  [Types.ORDER]: Package,
  [Types.PRODUCT]: Tag,
  [Types.MASTER_RECORD]: Database,
};

/** The row's own icon (pages), else its result type's. */
export function entryIcon(entry: SearchEntry): ComponentType<LucideProps> {
  return entry.icon ?? TYPE_ICONS[entry.type] ?? FileText;
}

/** Row type of "search records for …", which opens the results page. */
const SUBMIT_TYPE = 'submit';

function submitEntry(query: string): SearchEntry {
  const text = normaliseSearchQuery(query);
  return {
    key: SUBMIT_TYPE,
    title: `${SearchText.SEARCH_FOR} "${text}"`,
    path: searchResultsPath(text),
    type: SUBMIT_TYPE,
    icon: Search,
    actions: [],
  };
}

/** The rows ↑/↓ moves through, in the order they are shown. */
export function selectableEntries(state: SearchBoxState): SearchEntry[] {
  if (!state.query.trim()) {
    return state.recentEntries;
  }
  return [...(state.canSearch ? [submitEntry(state.query)] : []), ...state.pageEntries];
}

export const isSubmitEntry = (entry: SearchEntry) => entry.type === SUBMIT_TYPE;

export const optionId = (listId: string, entry: SearchEntry) =>
  `${listId}-${entry.key.replace(/[^\w-]/g, '_')}`;

interface SearchPanelProps {
  state: SearchBoxState;
  listId: string;
  activeKey: string | undefined;
  onHover: (entry: SearchEntry) => void;
  onOpen: (entry: SearchEntry) => void;
  className?: string;
}

function SectionTitle({ children }: Readonly<{ children: string }>) {
  return (
    <div className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
      {children}
    </div>
  );
}

function Row({
  entry,
  listId,
  isActive,
  onHover,
  onOpen,
}: Readonly<{
  entry: SearchEntry;
  listId: string;
  isActive: boolean;
  onHover: (entry: SearchEntry) => void;
  onOpen: (entry: SearchEntry) => void;
}>) {
  return (
    <li className="mx-1.5">
      <button
        type="button"
        id={optionId(listId, entry)}
        aria-current={isActive || undefined}
        // Out of the tab order: the box keeps focus and ↑/↓ moves the highlight.
        tabIndex={-1}
        onMouseEnter={() => onHover(entry)}
        // Keep focus in the box so the panel stays open.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onOpen(entry)}
        className={cn(
          'group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left',
          isActive ? 'bg-slate-100' : 'hover:bg-slate-50'
        )}
      >
        <RowContent entry={entry} isActive={isActive} />
      </button>
    </li>
  );
}

function RowContent({ entry, isActive }: Readonly<{ entry: SearchEntry; isActive: boolean }>) {
  const Icon = entryIcon(entry);
  return (
    <>
      <span
        className={cn(
          'grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-slate-600',
          isActive ? 'bg-white' : 'bg-slate-100'
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-900">{entry.title}</span>
        {entry.subtitle && (
          <span className="block truncate text-xs text-slate-500">{entry.subtitle}</span>
        )}
      </span>
      {isActive && (
        <span className="flex flex-shrink-0 items-center gap-1 text-[11px] text-slate-400">
          {isSubmitEntry(entry) && SearchText.PRESS_ENTER}
          <CornerDownLeft className="h-3.5 w-3.5" aria-hidden />
        </span>
      )}
    </>
  );
}

function Message({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="px-4 py-6 text-center text-sm text-slate-500">{children}</div>;
}

export function SearchPanel({
  state,
  listId,
  activeKey,
  onHover,
  onOpen,
  className,
}: Readonly<SearchPanelProps>) {
  const rowProps = { listId, onHover, onOpen };
  const row = (entry: SearchEntry) => (
    <Row key={entry.key} entry={entry} isActive={entry.key === activeKey} {...rowProps} />
  );

  let body: React.ReactNode;
  if (!state.query.trim()) {
    body =
      state.recentEntries.length > 0 ? (
        <>
          <SectionTitle>{SearchText.RECENT}</SectionTitle>
          <ul>
            {state.recentEntries.map((entry) => row({ ...entry, icon: entry.icon ?? History }))}
          </ul>
        </>
      ) : (
        <Message>{SearchText.TYPE_MORE}</Message>
      );
  } else {
    body = (
      <>
        {state.canSearch ? (
          <ul className="pt-1.5">{row(submitEntry(state.query))}</ul>
        ) : (
          <Message>{SearchText.TYPE_MORE}</Message>
        )}
        {state.pageEntries.length > 0 && (
          <>
            <SectionTitle>{SearchText.PAGES}</SectionTitle>
            <ul>{state.pageEntries.map(row)}</ul>
          </>
        )}
      </>
    );
  }

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-slate-200 bg-white', className)}>
      <div id={listId} className="max-h-[min(70vh,32rem)] overflow-y-auto pb-2">
        {body}
      </div>
    </div>
  );
}
