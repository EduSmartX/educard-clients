import { Download, Lock, Play, Printer } from 'lucide-react';
import { API_ENDPOINTS, type PlatformLineDetail } from '@educard/shared';
import { downloadFile } from '../../api';
import { EmptyState, SectionCard } from '../common';
import { ConsoleButton as Button, ToneBadge } from '../console';
import { useLineAction } from '../../hooks';

interface LinePrintStepProps {
  orderId: string;
  line: PlatformLineDetail;
  canAct: boolean;
}

/** Step 3: printer files per print profile, once the proof is approved. */
export function LinePrintStep({ orderId, line, canAct }: Readonly<LinePrintStepProps>) {
  const action = useLineAction(orderId, line.item_id);
  const { print } = line;

  if (!print.approved) {
    return (
      <EmptyState
        icon={Lock}
        title="Printing unlocks once the school approves the proof"
        description={line.approval.approval_rule}
      />
    );
  }

  return (
    <div className="space-y-4">
      {canAct && print.can_start_processing && (
        <SectionCard title="Start printing" icon={Play} tone="emerald">
          <p className="mb-3 text-xs text-slate-600">
            Moves the order to Processing so the school knows printing has started.
          </p>
          <Button
            disabled={action.isPending}
            onClick={() => action.mutate({ action: 'start_processing' })}
          >
            <Play aria-hidden /> Start processing
          </Button>
        </SectionCard>
      )}
      <SectionCard
        title="Printer files"
        description="Choose your printer's profile"
        icon={Printer}
        tone="blue"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {print.profiles.map((profile) => (
            <div
              key={profile.id}
              className="rounded-[10px] border border-slate-200 bg-[linear-gradient(180deg,#f8fbff_0,#ffffff_60px)] p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900">{profile.name}</p>
                <ToneBadge tone="blue">{profile.dpi} DPI</ToneBadge>
              </div>
              <div className="flex flex-wrap gap-2">
                {print.formats.map((format) => (
                  <Button
                    key={format.value}
                    variant="outline"
                    onClick={() =>
                      downloadFile(
                        API_ENDPOINTS.PLATFORM.STORE.LINE_PRINT(
                          orderId,
                          line.item_id,
                          format.value,
                          profile.id
                        ),
                        `cards-${line.item_id}`
                      )
                    }
                  >
                    <Download aria-hidden /> {format.label}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
