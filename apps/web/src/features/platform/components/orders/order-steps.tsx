import { Check } from 'lucide-react';
import type { PlatformOrderDetail } from '@educard/shared';
import { cn } from '@/lib/utils';

const DONE_LINE = 'bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]';

/** The order's journey: done, current and upcoming steps. */
export function OrderSteps({ steps }: Readonly<{ steps: PlatformOrderDetail['steps'] }>) {
  return (
    <ol className="flex w-full items-start overflow-x-auto pb-2">
      {steps.map((step, index) => (
        <li
          key={step.status}
          className="flex min-w-[96px] flex-1 flex-col items-center text-center"
        >
          <div className="flex w-full items-center">
            <span
              className={cn(
                'h-[3px] flex-1 rounded-full',
                index === 0 && 'invisible',
                index > 0 && (step.state === 'todo' ? 'bg-slate-200' : DONE_LINE)
              )}
            />
            <span
              className={cn(
                'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold',
                step.state === 'done' &&
                  'bg-[linear-gradient(135deg,#14b8a6,#7c3aed)] text-white shadow-[0_4px_10px_-4px_rgba(109,40,217,0.6)]',
                step.state === 'current' &&
                  'border-2 border-violet-500 bg-[#f3efff] text-violet-700 ring-4 ring-violet-100',
                step.state === 'todo' && 'border-2 border-slate-200 bg-white text-slate-400'
              )}
              aria-current={step.state === 'current' ? 'step' : undefined}
            >
              {step.state === 'done' ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                'h-[3px] flex-1 rounded-full',
                index === steps.length - 1 && 'invisible',
                index < steps.length - 1 && (step.state === 'done' ? DONE_LINE : 'bg-slate-200')
              )}
            />
          </div>
          <span
            className={cn(
              'text-2xs mt-2',
              step.state === 'todo' && 'text-slate-400',
              step.state === 'done' && 'font-medium text-slate-700',
              step.state === 'current' && 'font-semibold text-violet-700'
            )}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
