import { Archive, BarChart3, Pencil, RotateCcw } from 'lucide-react';
import type { MasterRecord, MasterTableSchema } from '@educard/shared';
import { cn } from '@/lib/utils';
import { RowActions, StatusPill, ToneBadge, toneForIndex, type ConsoleColumn } from '../console';
import { capitalize, plural } from '../../utils/platform-format';

export interface MasterRowActions {
  onEdit: (record: MasterRecord) => void;
  onDelete: (record: MasterRecord) => void;
  onRestore: (record: MasterRecord) => void;
  onViewUsage: (record: MasterRecord) => void;
}

// Generic field labels that read better with the record type in front: "Subject Name".
const QUALIFIED_LABELS = new Set(['name', 'code']);

export function masterCellValue(table: MasterTableSchema, record: MasterRecord, name: string) {
  const field = table.fields.find((item) => item.name === name);
  const value = record[name];
  if (field?.type === 'boolean') {
    return value ? (
      <ToneBadge tone="emerald">Yes</ToneBadge>
    ) : (
      <span className="text-slate-400">No</span>
    );
  }
  if (field?.type === 'choice') {
    const index = field.choices.findIndex((choice) => choice.value === value);
    return index < 0 ? (
      String(value ?? '—')
    ) : (
      <ToneBadge tone={toneForIndex(index)}>{field.choices[index].label}</ToneBadge>
    );
  }
  return value === '' || value === null || value === undefined ? (
    <span className="text-slate-400">—</span>
  ) : (
    String(value)
  );
}

/** "12 Classes" / "1 Class" for a record's usage count. */
export function usageText(table: MasterTableSchema, record: MasterRecord) {
  const count = record.usage_count ?? 0;
  const unit = capitalize(table.usage?.unit ?? 'records');
  return `${count.toLocaleString()} ${count === 1 ? unit.replace(/(es|s)$/, '') : unit}`;
}

/** The name shown for a record in titles and dialogs. */
export const masterRecordName = (table: MasterTableSchema, record: MasterRecord) =>
  String(record[table.list_columns[0]] ?? '');

function columnHeader(table: MasterTableSchema, name: string) {
  const label = table.fields.find((field) => field.name === name)?.label ?? name;
  return QUALIFIED_LABELS.has(label.toLowerCase()) ? `${table.item_label} ${label}` : label;
}

/** Columns for a master: its list columns, usage, status and the row's actions. */
export function buildMasterColumns(
  table: MasterTableSchema,
  actions: MasterRowActions,
  hiddenColumns: readonly string[] = []
): ConsoleColumn<MasterRecord>[] {
  const visible = table.list_columns.filter((name) => !hiddenColumns.includes(name));
  const columns: ConsoleColumn<MasterRecord>[] = visible.map((name, index) => ({
    key: name,
    header: columnHeader(table, name),
    cell: (row: MasterRecord) =>
      index === 0 ? (
        <span className={cn('font-medium', row.is_deleted && 'text-slate-400 line-through')}>
          {masterCellValue(table, row, name)}
        </span>
      ) : (
        masterCellValue(table, row, name)
      ),
  }));

  if (table.usage) {
    columns.push({
      key: 'usage',
      header: table.usage.label,
      cell: (row: MasterRecord) => usageText(table, row),
    });
  }

  columns.push(
    {
      key: 'status',
      header: 'Usage Status',
      cell: (row: MasterRecord) =>
        row.is_deleted ? (
          <StatusPill tone="slate">Archived</StatusPill>
        ) : (
          <StatusPill tone="emerald">Active</StatusPill>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'w-20',
      cell: (row: MasterRecord) => (
        <RowActions
          label={masterRecordName(table, row) || plural(table.item_label)}
          onEdit={row.is_deleted ? undefined : () => actions.onEdit(row)}
          actions={[
            {
              label: 'Edit',
              icon: Pencil,
              onSelect: () => actions.onEdit(row),
              hidden: row.is_deleted,
            },
            {
              label: 'View usage',
              icon: BarChart3,
              onSelect: () => actions.onViewUsage(row),
              hidden: !table.usage,
            },
            {
              label: 'Archive',
              icon: Archive,
              onSelect: () => actions.onDelete(row),
              destructive: true,
              hidden: row.is_deleted || !table.allow_delete,
            },
            {
              label: 'Restore',
              icon: RotateCcw,
              onSelect: () => actions.onRestore(row),
              hidden: !row.is_deleted,
            },
          ]}
        />
      ),
    }
  );
  return columns;
}
