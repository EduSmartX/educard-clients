import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: Readonly<EmptyStateProps>) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[7px] border border-dashed border-slate-200 bg-white/60 px-5 py-8 text-center">
      <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#f3efff] text-violet-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-[0.8125rem] font-semibold text-slate-900">{title}</p>
      {description && <p className="text-2xs mt-1 max-w-md text-slate-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
