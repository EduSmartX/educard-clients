import { BarChart3, School } from 'lucide-react';
import type { MasterRecord, MasterTableSchema } from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CONSOLE_SECONDARY_BUTTON } from '../console';
import { capitalize } from '../../utils/platform-format';
import { masterRecordName } from './master-columns';

interface MasterUsageDialogProps {
  table: MasterTableSchema;
  record: MasterRecord | null;
  onOpenChange: (open: boolean) => void;
}

/** "View usage": how many live records use this one, and across how many schools. */
export function MasterUsageDialog({
  table,
  record,
  onOpenChange,
}: Readonly<MasterUsageDialogProps>) {
  const unit = table.usage?.unit ?? 'records';
  const stats = [
    { icon: BarChart3, label: table.usage?.label ?? 'In use', value: record?.usage_count ?? 0 },
    { icon: School, label: 'Schools', value: record?.usage_schools ?? 0 },
  ];
  return (
    <Dialog open={!!record} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[9px] p-5">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold text-slate-900">
            Usage: {record ? masterRecordName(table, record) : ''}
          </DialogTitle>
          <DialogDescription className="text-2xs text-slate-500">
            Live {unit} using this {table.item_label.toLowerCase()}. Archiving it keeps these as
            they are and hides it from new dropdowns.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-3">
          {stats.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="rounded-[7px] border border-slate-200 bg-gradient-to-br from-white to-teal-50/50 px-3 py-2.5"
            >
              <dt className="text-2xs flex items-center gap-1.5 text-slate-500">
                <Icon className="h-3 w-3 text-teal-600" aria-hidden />
                {capitalize(label)}
              </dt>
              <dd className="mt-1 text-[1.1875rem] font-bold text-slate-900">
                {value.toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button className={CONSOLE_SECONDARY_BUTTON} onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
