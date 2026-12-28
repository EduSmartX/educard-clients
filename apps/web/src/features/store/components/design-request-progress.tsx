/**
 * A design request's progress (Submitted → Accepted → In design → review → Ready) and its
 * stage badge. The school and the EduCard console share these, each with its own wording.
 */
import { Check } from 'lucide-react';
import {
  DESIGN_REQUEST_CONSOLE_LABELS,
  DESIGN_REQUEST_STAGE,
  DESIGN_REQUEST_STAGE_LABELS,
  DESIGN_REQUEST_STAGE_TONE,
  type DesignRequestStep,
} from '@educard/shared';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Audience = 'school' | 'console';

const TONE_CLASSES: Record<string, string> = {
  neutral: 'bg-slate-100 text-slate-700 hover:bg-slate-100',
  info: 'bg-sky-100 text-sky-800 hover:bg-sky-100',
  warning: 'bg-amber-100 text-amber-800 hover:bg-amber-100',
  success: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  danger: 'bg-rose-100 text-rose-800 hover:bg-rose-100',
};

function labels(audience: Audience) {
  return audience === 'school' ? DESIGN_REQUEST_STAGE_LABELS : DESIGN_REQUEST_CONSOLE_LABELS;
}

export function DesignRequestStageBadge({
  stage,
  audience = 'school',
}: Readonly<{ stage: string; audience?: Audience }>) {
  const tone = DESIGN_REQUEST_STAGE_TONE[stage] ?? 'neutral';
  return (
    <Badge className={cn('shrink-0 font-medium', TONE_CLASSES[tone])}>
      {labels(audience)[stage] ?? stage}
    </Badge>
  );
}

interface DesignRequestProgressProps {
  steps: DesignRequestStep[];
  stage: string;
  audience?: Audience;
  /** Labels under the bar; off for compact cards. */
  showLabels?: boolean;
  className?: string;
}

export function DesignRequestProgress({
  steps,
  stage,
  audience = 'school',
  showLabels = true,
  className,
}: Readonly<DesignRequestProgressProps>) {
  const names = labels(audience);
  const rejected = stage === DESIGN_REQUEST_STAGE.REJECTED;
  const changes = stage === DESIGN_REQUEST_STAGE.CHANGES_REQUESTED;
  let currentColor = 'bg-violet-500';
  if (rejected) {
    currentColor = 'bg-rose-500';
  }
  if (changes) {
    currentColor = 'bg-amber-500';
  }

  return (
    <ol
      className={cn('grid gap-1.5', className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      aria-label="Design progress"
    >
      {steps.map((step) => {
        let label = names[step.code] ?? step.label;
        if (step.current && changes) {
          label = names.changes_requested;
        }
        if (step.current && rejected) {
          label = names.rejected;
        }
        return (
          <li
            key={step.code}
            className="min-w-0 space-y-1.5"
            aria-current={step.current ? 'step' : undefined}
          >
            <span
              className={cn(
                'block h-1.5 rounded-full',
                step.done && 'bg-emerald-500',
                step.current && currentColor,
                !step.done && !step.current && 'bg-muted'
              )}
            />
            {showLabels && (
              <span
                className={cn(
                  'flex items-center gap-1 text-[11px] leading-tight',
                  step.done || step.current ? 'text-foreground' : 'text-muted-foreground',
                  step.current && 'font-semibold'
                )}
              >
                {step.done && <Check className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden />}
                <span className="truncate">{label}</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
