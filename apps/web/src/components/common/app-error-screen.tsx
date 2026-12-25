import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AppErrorScreenProps {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
  /** Fill the whole window (app level) or only the content area (inside the layout). */
  fullScreen?: boolean;
}

/** A plain message with one action, shown instead of a blank page when something fails. */
export function AppErrorScreen({
  title,
  message,
  actionLabel,
  onAction,
  fullScreen = true,
}: AppErrorScreenProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-4 p-6 text-center ${
        fullScreen ? 'min-h-screen' : 'min-h-[60vh]'
      }`}
    >
      <AlertTriangle className="h-10 w-10 text-amber-500" aria-hidden="true" />
      <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
      <p className="max-w-md text-sm text-slate-600">{message}</p>
      <Button onClick={onAction}>{actionLabel}</Button>
    </div>
  );
}
