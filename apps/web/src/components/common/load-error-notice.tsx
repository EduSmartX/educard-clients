import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Something on the page could not load: says what, and offers to try again. */
export function LoadErrorNotice({
  what,
  onRetry,
  retrying = false,
}: Readonly<{ what: string; onRetry: () => void; retrying?: boolean }>) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <span className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        Could not load {what}.
      </span>
      <Button size="sm" variant="outline" onClick={onRetry} disabled={retrying}>
        {retrying ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <RotateCw className="h-4 w-4" aria-hidden />
        )}
        Try again
      </Button>
    </div>
  );
}
