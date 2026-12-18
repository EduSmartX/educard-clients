/**
 * Page search: matches the user's own menu entries on the device, so "fees",
 * "attendance" or "apply leave" find the right screen from the first keystroke with
 * no API call. Each app builds the entries from its menu config.
 */

import type { SearchPageEntry } from "../types/search";

const RANK_EXACT = 0;
const RANK_PREFIX = 1;
const RANK_WORD_PREFIX = 2;
const RANK_KEYWORD = 3;
const RANK_SECTION = 4;
const NO_MATCH = Number.POSITIVE_INFINITY;

const lower = (text: string) => text.toLocaleLowerCase().trim();

/** Every query word starts some word of `text`. */
function everyWordStarts(text: string, words: string[]): boolean {
  const textWords = lower(text).split(/[\s/&,-]+/);
  return words.every((word) =>
    textWords.some((textWord) => textWord.startsWith(word)),
  );
}

function rank(entry: SearchPageEntry, query: string, words: string[]): number {
  const label = lower(entry.label);
  if (label === query) {
    return RANK_EXACT;
  }
  if (label.startsWith(query)) {
    return RANK_PREFIX;
  }
  if (everyWordStarts(entry.label, words)) {
    return RANK_WORD_PREFIX;
  }
  const keywords = [entry.label, ...(entry.keywords ?? [])].join(" ");
  if (everyWordStarts(keywords, words)) {
    return RANK_KEYWORD;
  }
  if (entry.section && everyWordStarts(`${entry.section} ${keywords}`, words)) {
    return RANK_SECTION;
  }
  return NO_MATCH;
}

/** Entries matching `q`, best first, at most `limit`, one per path. */
export function searchPages<E extends SearchPageEntry>(
  entries: readonly E[],
  q: string,
  limit: number,
): E[] {
  const query = lower(q).replace(/\s+/g, " ");
  if (!query) {
    return [];
  }
  const words = query.split(" ");
  const seen = new Set<string>();
  return entries
    .map((entry, index) => ({ entry, index, rank: rank(entry, query, words) }))
    .filter(({ rank: score }) => score !== NO_MATCH)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ entry }) => entry)
    .filter((entry) => {
      if (seen.has(entry.path)) {
        return false;
      }
      seen.add(entry.path);
      return true;
    })
    .slice(0, limit);
}

/**
 * Extra words for common menu labels, so module names find their pages
 * ("results" finds Marks, "payments" finds Fee Payments). Keyed by lower-case label word.
 */
export const PAGE_SEARCH_SYNONYMS: Record<string, readonly string[]> = {
  marks: ["results", "grades", "scores"],
  fee: ["fees", "payments", "dues"],
  fees: ["fee", "payments", "dues"],
  payments: ["fees", "receipts"],
  attendance: ["present", "absent"],
  leave: ["leaves", "holiday request", "absence"],
  timetable: ["schedule", "periods"],
  homework: ["assignments"],
  announcements: ["notices", "circulars"],
  exams: ["tests", "exam"],
  holidays: ["calendar", "holiday"],
  calendar: ["holidays"],
  feedback: ["complaints", "tickets", "support"],
  students: ["pupils", "student"],
  teachers: ["staff", "teacher"],
  classes: ["sections", "class"],
};

/** Synonyms for every word of a label. */
export function synonymsFor(label: string): string[] {
  return lower(label)
    .split(/\s+/)
    .flatMap((word) => PAGE_SEARCH_SYNONYMS[word] ?? []);
}
