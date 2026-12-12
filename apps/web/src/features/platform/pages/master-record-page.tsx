/**
 * Add / edit page for every master table (/platform/masters/:masterKey/new and
 * /platform/masters/:masterKey/:recordId). The table and its form come from the
 * backend's master schema, so a new master needs no new page.
 */
import { ArrowLeft, Database } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConsoleHeader } from '../components/console';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { EmptyState } from '../components/common';
import { masterIcon } from '../components/masters/master-icons';
import { MasterRecordForm } from '../components/masters/master-record-form';
import { useMasterRecord, useMasterTables } from '../hooks';

export default function MasterRecordPage() {
  const { masterKey = '', recordId } = useParams();
  const navigate = useNavigate();
  const isNew = !recordId;
  const { data: tables, isLoading: tablesLoading } = useMasterTables();
  const { data: record, isLoading: recordLoading } = useMasterRecord(masterKey, recordId);
  const table = tables?.find((item) => item.key === masterKey);
  const backTo = `${ROUTES.PLATFORM.MASTERS}?master=${encodeURIComponent(masterKey)}`;
  const goBack = () => navigate(backTo);

  const backButton = (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Master Data / {table?.label ?? ''}
    </button>
  );

  if (tablesLoading || (!isNew && recordLoading)) {
    return <Skeleton className="h-96 rounded-[9px]" />;
  }

  const unavailable = !table || (isNew ? !table.allow_create : !record);
  if (unavailable) {
    return (
      <div className="space-y-6">
        {backButton}
        <EmptyState
          icon={Database}
          title={isNew ? 'Records cannot be added here' : 'Record not found'}
          description="It may have been removed, or this master does not allow it."
        />
      </div>
    );
  }

  const itemLabel = table.item_label.toLowerCase();
  const recordName = record ? String(record[table.list_columns[0]] ?? '') : '';
  return (
    <div className="space-y-4">
      {backButton}
      <ConsoleHeader
        title={isNew ? `Add ${itemLabel}` : recordName || `Edit ${itemLabel}`}
        icon={masterIcon(table.key)}
        description={table.description}
      />
      <MasterRecordForm
        key={record?.public_id ?? 'new'}
        table={table}
        record={record ?? null}
        onDone={goBack}
      />
    </div>
  );
}
