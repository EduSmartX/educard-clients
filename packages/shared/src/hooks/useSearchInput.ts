/**
 * Search box state shared by every list, filter and picker (web and mobile).
 *
 * The box keeps what the user types; the search (the value that reaches the API or the
 * list filter) is applied SEARCH_DEBOUNCE_MS after typing stops, or at once on Enter /
 * the search key and on clear. Spaces at either end never trigger a new search.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SEARCH_DEBOUNCE_MS } from "../constants/config";

export interface SearchInputState {
  /** What is in the box. */
  text: string;
  /** For the input's change handler. */
  setText: (text: string) => void;
  /** Search now (Enter, the search key, blur). */
  submit: () => void;
  /** Empty the box and search for everything at once. */
  clear: () => void;
}

/**
 * Drive a search box whose applied value lives elsewhere (URL params, a store, a parent).
 *
 * The box remembers the last value it applied, so its own updates never overwrite newer
 * typing; a change from outside (filters reset, Back / Forward) is shown in the box.
 *
 * @param applied - The search currently in effect.
 * @param onApply - Called with the trimmed text when it should take effect.
 */
export function useSearchInput(
  applied: string,
  onApply: (query: string) => void,
  delay: number = SEARCH_DEBOUNCE_MS,
): SearchInputState {
  const [text, setText] = useState(applied);
  const onApplyRef = useRef(onApply);
  const lastAppliedRef = useRef(applied);

  useEffect(() => {
    onApplyRef.current = onApply;
  }, [onApply]);

  useEffect(() => {
    if (applied !== lastAppliedRef.current) {
      lastAppliedRef.current = applied;
      setText(applied);
    }
  }, [applied]);

  const apply = useCallback((value: string) => {
    const query = value.trim();
    if (query === lastAppliedRef.current) {
      return;
    }
    lastAppliedRef.current = query;
    onApplyRef.current(query);
  }, []);

  useEffect(() => {
    if (text.trim() === lastAppliedRef.current) {
      return undefined;
    }
    const timer = setTimeout(() => apply(text), delay);
    return () => clearTimeout(timer);
  }, [text, delay, apply]);

  const submit = useCallback(() => apply(text), [apply, text]);
  const clear = useCallback(() => {
    setText("");
    apply("");
  }, [apply]);

  return { text, setText, submit, clear };
}

/** A search box with its own applied value: `query` is what to search or filter by. */
export function useSearchQuery(
  initial = "",
  delay: number = SEARCH_DEBOUNCE_MS,
): SearchInputState & { query: string } {
  const [query, setQuery] = useState(initial.trim());
  const input = useSearchInput(query, setQuery, delay);
  return { ...input, query };
}
