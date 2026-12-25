/**
 * One master's records (EduCard admins), the mobile version of the web console's
 * Master Data list: search, the master's own filters (from its schema), archived
 * records on request, and edit / archive / restore on each row. Archiving hides a
 * record from future dropdowns; records already using it keep it.
 */

import {
  masterColumnHeader,
  masterDisplayValue,
  masterRecordName,
  masterUsageText,
  plural,
  toneForIndex,
  type ListParams,
  type MasterRecord,
  type MasterTableSchema,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Database, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ConfirmDialog } from '@/components/common';
import {
  FilterSelect,
  PlatformDetailScreen,
  PlatformListScreen,
  ToneBadge,
  useDeleteMasterRecord,
  useListControls,
  useMasterRecordPages,
  useMasterTables,
  useRestoreMasterRecord,
  type FilterChip,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

const ARCHIVED = 'archived';

/** " · 3 schools" after a record's usage; empty when no school uses it. */
function usageSchoolsSuffix(count: number | null | undefined): string {
  if (!count) {
    return '';
  }
  const noun = count === 1 ? 'school' : 'schools';
  return ` · ${count.toLocaleString()} ${noun}`;
}

function MasterRow({
  table,
  record,
  onEdit,
  onArchive,
  onRestore,
}: Readonly<{
  table: MasterTableSchema;
  record: MasterRecord;
  onEdit: () => void;
  onArchive?: () => void;
  onRestore: () => void;
}>) {
  const [nameColumn, ...otherColumns] = table.list_columns;
  const archived = record.is_deleted;
  // Choices show as coloured badges; the other columns as "Label: value" lines.
  const badges = otherColumns
    .map(name => ({ name, cell: masterDisplayValue(table, record, name) }))
    .filter(({ cell }) => cell.kind === 'choice' && cell.text);
  const lines = otherColumns
    .map(name => ({ name, cell: masterDisplayValue(table, record, name) }))
    .filter(({ cell }) => cell.kind !== 'choice' && cell.text)
    .map(
      ({ name, cell }) => `${masterColumnHeader(table, name)}: ${cell.text}`,
    );

  return (
    <TouchableOpacity
      style={[platformStyles.card, archived && styles.archivedCard]}
      onPress={archived ? undefined : onEdit}
      disabled={archived}
    >
      <Text
        style={[platformStyles.title, archived && styles.archivedTitle]}
        numberOfLines={2}
      >
        {masterDisplayValue(table, record, nameColumn).text || '—'}
      </Text>
      {badges.length || archived ? (
        <View style={platformStyles.badges}>
          {badges.map(({ name, cell }) => (
            <ToneBadge
              key={name}
              tone={toneForIndex(cell.index)}
              label={cell.text}
            />
          ))}
          {archived ? <ToneBadge tone="slate" label="Archived" /> : null}
        </View>
      ) : null}
      {lines.map(line => (
        <Text key={line} style={platformStyles.meta} numberOfLines={2}>
          {line}
        </Text>
      ))}
      {table.usage ? (
        <Text style={platformStyles.meta}>
          {`${table.usage.label}: ${masterUsageText(table, record)}`}
          {usageSchoolsSuffix(record.usage_schools)}
        </Text>
      ) : null}
      <View style={platformStyles.actions}>
        {archived ? (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            onPress={onRestore}
          >
            <Text style={platformStyles.outlineButtonText}>Restore</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            onPress={onEdit}
          >
            <Text style={platformStyles.outlineButtonText}>Edit</Text>
          </TouchableOpacity>
        )}
        {onArchive && !archived ? (
          <TouchableOpacity
            style={platformStyles.dangerButton}
            onPress={onArchive}
          >
            <Text style={platformStyles.dangerButtonText}>Archive</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

type Pending = { kind: 'archive' | 'restore'; record: MasterRecord } | null;

/** A master's records; archived ones only on request, as the web's "Show inactive / hidden" switch. */
function MasterRecordsList({ table }: Readonly<{ table: MasterTableSchema }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const controls = useListControls();
  const { search, chip } = controls;
  const [filters, setFilters] = useState<Record<string, string>>({});
  const filterFields = table.fields.filter(field =>
    table.filter_fields.includes(field.name),
  );
  const params = useMemo<ListParams>(
    () => ({
      ...filters,
      search,
      include_deleted: chip === ARCHIVED ? 'true' : undefined,
    }),
    [filters, search, chip],
  );
  const query = useMasterRecordPages(table.key, params);
  const archive = useDeleteMasterRecord(table.key);
  const restore = useRestoreMasterRecord(table.key);
  const [pending, setPending] = useState<Pending>(null);
  const itemLabel = table.item_label.toLowerCase();

  const openForm = (record?: MasterRecord) =>
    navigation.navigate('PlatformMasterRecord', {
      masterKey: table.key,
      recordId: record?.public_id,
    });

  const chips: FilterChip[] | undefined = table.allow_delete
    ? [
        { value: '', label: 'Active only' },
        { value: ARCHIVED, label: 'Include archived' },
      ]
    : undefined;

  const close = () => setPending(null);
  const confirm = () => {
    if (!pending) {
      return;
    }
    const mutation = pending.kind === 'archive' ? archive : restore;
    mutation.mutate(pending.record.public_id, { onSuccess: close });
  };
  const isArchive = pending?.kind === 'archive';
  const verb = isArchive ? 'Archive' : 'Restore';

  return (
    <>
      <PlatformListScreen
        title={table.label}
        subtitle={`Master data · ${table.group}`}
        showBack
        headerRight={
          table.allow_create ? (
            <TouchableOpacity
              accessibilityLabel={`Add ${itemLabel}`}
              onPress={() => openForm()}
            >
              <Plus size={24} color="#fff" />
            </TouchableOpacity>
          ) : undefined
        }
        search={controls.search}
        onSearch={controls.setSearch}
        searchPlaceholder={`Filter ${table.label.toLowerCase()} by name or code`}
        chips={chips}
        filterLabel="Show"
        chip={chip}
        onChip={controls.setChip}
        scope={
          filterFields.length ? (
            <View style={styles.filters}>
              {filterFields.map(field => (
                <FilterSelect
                  key={field.name}
                  label={field.label}
                  chips={[
                    { value: '', label: `All ${plural(field.label)}` },
                    ...field.choices,
                  ]}
                  value={filters[field.name] ?? ''}
                  onChange={value =>
                    setFilters(current => ({ ...current, [field.name]: value }))
                  }
                />
              ))}
            </View>
          ) : undefined
        }
        query={query}
        keyOf={record => record.public_id}
        renderItem={record => (
          <MasterRow
            table={table}
            record={record}
            onEdit={() => openForm(record)}
            onArchive={
              table.allow_delete
                ? () => setPending({ kind: 'archive', record })
                : undefined
            }
            onRestore={() => setPending({ kind: 'restore', record })}
          />
        )}
        noun={itemLabel}
        emptyIcon={<Database size={40} color="#94a3b8" />}
        emptyMessage={`No ${table.label.toLowerCase()} match these filters`}
        errorMessage={`Could not load ${table.label.toLowerCase()}`}
      />
      {pending ? (
        <ConfirmDialog
          visible
          title={`${verb} ${masterRecordName(table, pending.record) || itemLabel}?`}
          message={
            isArchive
              ? `It is hidden from future dropdowns. Records that already use this ${itemLabel} keep it, and you can restore it later.`
              : 'It shows in dropdowns again.'
          }
          confirmText={verb}
          confirmVariant={isArchive ? 'danger' : 'success'}
          isLoading={archive.isPending || restore.isPending}
          onCancel={close}
          onConfirm={confirm}
        />
      ) : null}
    </>
  );
}

/** One master's records; each master gets a fresh list (search, filters). */
export default function MasterRecordsScreen() {
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformMasterRecords'>>();
  const { data: tables, isLoading, isRefetching, refetch } = useMasterTables();
  const table = tables?.find(item => item.key === params.masterKey);

  if (!table) {
    return (
      <PlatformDetailScreen
        title="Master data"
        isLoading={isLoading}
        notFound
        notFoundMessage="This master table is not available"
        isRefetching={isRefetching}
        onRefresh={() => void refetch()}
      />
    );
  }
  return <MasterRecordsList key={table.key} table={table} />;
}

const styles = StyleSheet.create({
  filters: { paddingTop: 4 },
  archivedCard: { backgroundColor: '#f8fafc' },
  archivedTitle: { color: '#94a3b8', textDecorationLine: 'line-through' },
});
