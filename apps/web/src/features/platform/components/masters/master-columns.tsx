import { Archive, BarChart3, Pencil, RotateCcw } from 'lucide-react';
import {
  masterColumnHeader,
  masterRecordName,
  masterUsageText,
  type MasterRecord,
  type MasterTableSchema,
} from '@educard/shared';
import { cn } from '@/lib/utils';
import { RowActions, StatusPill, ToneBadge, toneForIndex, type ConsoleColumn } from '../console';
import { plural } from '../../utils/platform-format';

// The rules are shared with the mobile app (@educard/shared).
export { masterRecordName, masterUsageText as usageText };

export interface MasterRowActions {
  onEdit: (record: MasterRecord) => void;
  onDelete: (record: MasterRecord) => void;
  onRestore: (record: MasterRecord) => void;
  onViewUsage: (record: MasterRecord) => void;
}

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

/** Columns for a master: its list columns, usage, status and the row's actions. */
export function buildMasterColumns(
  table: MasterTableSchema,
  actions: MasterRowActions,
  hiddenColumns: readonly string[] = []
): ConsoleColumn<MasterRecord>[] {
  const visible = table.list_columns.filter((name) => !hiddenColumns.includes(name));
  const columns: ConsoleColumn<MasterRecord>[] = visible.map((name, index) => ({
    key: name,
    header: masterColumnHeader(table, name),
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
      cell: (row: MasterRecord) => masterUsageText(table, row),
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
