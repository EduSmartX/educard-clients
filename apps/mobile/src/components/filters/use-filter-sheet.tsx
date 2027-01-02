/**
 * One screen's filters in the standard sheet: pass the groups (each a value, its setter
 * and its options) and get the FilterModal to render, the active count for a filter
 * button, and the active filters as chips. Groups with up to two options show as chips
 * in the sheet, longer ones as a dropdown.
 */
import { useState } from 'react';

import type { ActiveFilterChip } from './FilterBar';
import {
  FilterModal,
  type FilterField,
  type FilterOption,
} from './FilterModal';

interface FilterGroupBase {
  name: string;
  label: string;
  icon?: string;
  /** An option with value '' ("All") is left out: no value means no filter. */
  options?: FilterOption[];
  placeholder?: string;
}

interface SingleFilterGroup extends FilterGroupBase {
  type?: 'select' | 'date';
  /** '' = no filter. */
  value: string;
  onChange: (value: string) => void;
}

interface MultiFilterGroup extends FilterGroupBase {
  type: 'multiselect';
  value: string[];
  onChange: (value: string[]) => void;
}

export type FilterGroup = SingleFilterGroup | MultiFilterGroup;

function isOn(value: string | string[]) {
  return Array.isArray(value) ? value.length > 0 : value !== '';
}

function activeLabel(group: FilterGroup): string {
  const values = Array.isArray(group.value) ? group.value : [group.value];
  const labels = values.map(
    value =>
      group.options?.find(option => option.value === value)?.label ?? value,
  );
  return `${group.label}: ${labels.join(', ')}`;
}

export function useFilterSheet(groups: FilterGroup[], title = 'Filters') {
  const [visible, setVisible] = useState(false);
  const active: ActiveFilterChip[] = groups
    .filter(group => isOn(group.value))
    .map(group => ({ key: group.name, label: activeLabel(group) }));

  const clear = (name: string) => {
    const group = groups.find(item => item.name === name);
    if (group?.type === 'multiselect') {
      group.onChange([]);
    } else {
      group?.onChange('');
    }
  };

  const fields: FilterField[] = groups.map(group => ({
    name: group.name,
    label: group.label,
    icon: group.icon,
    type: group.type ?? 'select',
    placeholder: group.placeholder,
    options: group.options?.filter(option => option.value !== ''),
  }));

  const sheet = (
    <FilterModal
      visible={visible}
      onClose={() => setVisible(false)}
      title={title}
      fields={fields}
      currentFilters={Object.fromEntries(
        groups.map(group => [group.name, group.value]),
      )}
      onApply={filters => {
        for (const group of groups) {
          const next = filters[group.name];
          if (group.type === 'multiselect') {
            group.onChange(Array.isArray(next) ? (next as string[]) : []);
          } else {
            group.onChange(typeof next === 'string' ? next : '');
          }
        }
      }}
    />
  );

  return {
    open: () => setVisible(true),
    count: active.length,
    active,
    clear,
    clearAll: () => active.forEach(item => clear(item.key)),
    sheet,
  };
}
