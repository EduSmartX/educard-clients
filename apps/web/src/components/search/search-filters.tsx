/**
 * Filters on the search results page: similar spellings (off by default) and a
 * created-or-updated date range that every module searches within. With no dates each
 * module searches as usual (dated ones only their recent days).
 */
import { useId } from 'react';
import { X } from 'lucide-react';
import {
  countSearchFilters,
  parseDate,
  SearchText,
  toApiDate,
  type SearchFilters,
} from '@educard/shared';
import { DatePicker } from '@/components/ui/date-picker';
import { Switch } from '@/components/ui/switch';

interface SearchFiltersBarProps {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
  rangeInvalid: boolean;
}

export function SearchFiltersBar({
  filters,
  onChange,
  rangeInvalid,
}: Readonly<SearchFiltersBarProps>) {
  const switchId = useId();
  const hintId = useId();
  const dateFrom = parseDate(filters.dateFrom);
  const dateTo = parseDate(filters.dateTo);

  return (
    <section
      aria-label={SearchText.FILTERS}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex items-center gap-3">
        <Switch
          id={switchId}
          aria-describedby={hintId}
          checked={!!filters.similarSpellings}
          onCheckedChange={(checked) => onChange({ ...filters, similarSpellings: checked })}
        />
        <label htmlFor={switchId} className="cursor-pointer">
          <span className="block text-sm font-medium text-slate-800">
            {SearchText.SIMILAR_SPELLINGS}
          </span>
          <span id={hintId} className="block text-xs text-slate-500">
            {SearchText.SIMILAR_SPELLINGS_HINT}
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-1 lg:shrink-0">
        {/* w-52 fits the longest date ("September 30, 2026"); nowrap keeps the row aligned. */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-sm font-medium whitespace-nowrap text-slate-800"
            title={SearchText.DATE_RANGE_HINT}
          >
            {SearchText.DATE_RANGE}
          </span>
          <DatePicker
            value={dateFrom}
            maxDate={dateTo ?? undefined}
            placeholder={SearchText.DATE_FROM}
            onChange={(date) => onChange({ ...filters, dateFrom: toApiDate(date) })}
            containerClassName="w-52 shrink-0"
            className="h-9 whitespace-nowrap"
          />
          <DatePicker
            value={dateTo}
            minDate={dateFrom ?? undefined}
            placeholder={SearchText.DATE_TO}
            onChange={(date) => onChange({ ...filters, dateTo: toApiDate(date) })}
            containerClassName="w-52 shrink-0"
            className="h-9 whitespace-nowrap"
          />
          {countSearchFilters(filters) > 0 && (
            <button
              type="button"
              onClick={() => onChange({})}
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap text-violet-700 hover:bg-violet-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              {SearchText.CLEAR_FILTERS}
            </button>
          )}
        </div>
        {rangeInvalid && (
          <p role="alert" className="text-xs text-red-600">
            {SearchText.DATE_RANGE_INVALID}
          </p>
        )}
      </div>
    </section>
  );
}
