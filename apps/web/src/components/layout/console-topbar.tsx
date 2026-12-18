import type { ReactNode } from 'react';
import { Bell, ChevronsUpDown, ShieldCheck } from 'lucide-react';
import { HeaderSearch, type SearchContext } from '@/components/search';
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { BRANDING } from '@/constants/branding';

/** The console's compact inline search box, with its ⌘K hint. */
const CONSOLE_SEARCH_BOX = {
  boxClassName:
    'h-8 rounded-[7px] border border-slate-200 bg-white/90 px-2.5 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/10',
  inputClassName: 'text-2xs',
  panelClassName: 'left-1/2 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2',
  trailing: (
    <kbd className="text-3xs rounded border border-violet-200 bg-[#f3efff] px-1 font-sans text-violet-700">
      ⌘K
    </kbd>
  ),
};

interface ConsoleTopbarProps {
  userName: string;
  userRole: string;
  userAvatar?: string;
  notificationCount: number;
  /** The profile dropdown's content (shared with the standard header). */
  menu: ReactNode;
  /** Platform search (⌘K); no box when left out. */
  search?: SearchContext;
}

/** "EduCard Admin" → "EA". */
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

/**
 * The EduCard console's 64px top bar: brand column the width of the sidebar, the
 * workspace chip, a centred search (⌘K / Ctrl+K focuses it; a button and dialog below
 * 1024px), notifications and profile.
 * A thin teal-to-purple line runs along its bottom edge.
 */
export function ConsoleTopbar({
  userName,
  userRole,
  userAvatar,
  notificationCount,
  menu,
  search,
}: Readonly<ConsoleTopbarProps>) {
  return (
    <div className="relative flex h-16 items-center">
      <div className="hidden h-full w-[184px] flex-shrink-0 items-center gap-2.5 border-r border-slate-200/80 px-5 lg:flex">
        <img
          src={BRANDING.LOGO.ICON}
          alt=""
          className="h-8 w-8 rounded-full object-cover ring-2 ring-teal-100"
        />
        <div className="min-w-0 leading-none">
          <p className="text-base font-bold">
            <span className="text-teal-600">Edu</span>
            <span className="text-slate-900">Card</span>
          </p>
          <p className="text-3xs mt-1 text-slate-500">School Platform</p>
        </div>
      </div>

      <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto_auto] items-center gap-3 pr-3 pl-16 sm:pr-6 lg:grid-cols-[1fr_auto_1fr] lg:pl-6">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-[7px] border border-teal-200 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-teal-800">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-teal-50">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600" aria-hidden />
          </span>
          <span>EduCard Platform</span>
        </span>

        {/* The box in the centre column from lg; below lg a search button (dialog) in
            its own column beside the actions. */}
        <div className="lg:w-[340px]">
          {search && (
            <HeaderSearch
              search={search}
              breakpoint="lg"
              inlineBox={CONSOLE_SEARCH_BOX}
              iconButtonClassName="h-8 w-8 rounded-[7px] border border-slate-200 bg-white/80 text-slate-600 hover:border-violet-200 hover:bg-[#f3efff] hover:text-violet-700"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            aria-label={notificationCount ? `${notificationCount} notifications` : 'Notifications'}
            className="relative grid h-8 w-8 place-items-center rounded-[7px] border border-slate-200 bg-white/80 text-slate-600 hover:border-violet-200 hover:bg-[#f3efff] hover:text-violet-700"
          >
            <Bell className="h-4 w-4" aria-hidden />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-0.5 text-[0.5625rem] font-bold text-white ring-2 ring-white">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-[8px] border border-slate-200 bg-white/90 px-2.5 py-1.5 text-left hover:border-violet-200"
              >
                {userAvatar ? (
                  <img src={userAvatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <span className="text-2xs grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-violet-600 font-semibold text-white">
                    {initials(userName)}
                  </span>
                )}
                <span className="hidden leading-tight sm:block">
                  <span className="block max-w-[150px] truncate text-xs font-semibold text-slate-900">
                    {userName}
                  </span>
                  <span className="text-3xs block max-w-[150px] truncate text-slate-500">
                    {userRole}
                  </span>
                </span>
                <ChevronsUpDown
                  className="hidden h-3.5 w-3.5 text-slate-400 sm:block"
                  aria-hidden
                />
              </button>
            </DropdownMenuTrigger>
            {menu}
          </DropdownMenu>
        </div>
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[linear-gradient(90deg,#0d9488,#6d28d9)] opacity-70"
      />
    </div>
  );
}
