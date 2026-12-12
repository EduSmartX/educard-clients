/**
 * Class names shared by console surfaces and buttons. Text uses the rem steps from
 * index.css (text-3xs 10px, text-2xs 11px) so the console scales with the page.
 */

/** A white card: summary cards, panels, section cards. */
export const CONSOLE_CARD =
  'rounded-[9px] border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]';

const BUTTON_BASE =
  'h-8 gap-1.5 rounded-[6px] px-3 text-2xs font-medium shadow-none active:scale-100 hover:shadow-none [&_svg]:size-3.5';

/** The teal-to-purple primary action ("Add New Subject", "Add School"). */
export const CONSOLE_PRIMARY_BUTTON = `${BUTTON_BASE} border-0 bg-[linear-gradient(110deg,#0d9488,#6d28d9)] text-white hover:brightness-[0.97]`;

/** Secondary outline action ("Export CSV", "Filters"). */
export const CONSOLE_SECONDARY_BUTTON = `${BUTTON_BASE} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;

/** Form controls (inputs, select triggers): 36px, 1px border, 12px text. */
export const CONSOLE_INPUT =
  'h-9 rounded-[6px] border border-slate-200 bg-white px-2.5 py-0 text-xs shadow-none hover:border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 focus-visible:border-teal-500 focus-visible:ring-2 focus-visible:ring-teal-500/10';

/** A multi-line control: the input look with room for three lines. */
// md:text-xs beats the base Textarea's md:text-sm.
export const CONSOLE_TEXTAREA = `${CONSOLE_INPUT} h-auto min-h-[72px] py-2 md:text-xs`;

/** Field labels in console forms. */
export const CONSOLE_LABEL = 'text-xs font-medium text-slate-700';

/** The section icon tile: a soft purple-to-teal tint. */
export const CONSOLE_ICON_TILE =
  'border border-[#e9ddff] bg-gradient-to-br from-[#f3efff] to-teal-50 text-violet-700';

/** The page-title tile: the brand teal-to-purple gradient with a soft glow. */
export const CONSOLE_HERO_TILE =
  'border-0 bg-[linear-gradient(135deg,#14b8a6_0%,#0d9488_35%,#7c3aed_100%)] text-white shadow-[0_6px_16px_-6px_rgba(109,40,217,0.55)]';

/** Tinted icon tiles per tone, for section cards and list rows. */
export const TONE_TILES = {
  violet: 'border border-[#e9ddff] bg-gradient-to-br from-[#f3efff] to-violet-50 text-violet-700',
  teal: 'border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 text-teal-700',
  blue: 'border border-sky-100 bg-gradient-to-br from-sky-50 to-blue-50 text-sky-700',
  amber: 'border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600',
  emerald:
    'border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-700',
  rose: 'border border-rose-100 bg-gradient-to-br from-rose-50 to-pink-50 text-rose-600',
  slate: 'border border-slate-200 bg-slate-50 text-slate-500',
} as const;
