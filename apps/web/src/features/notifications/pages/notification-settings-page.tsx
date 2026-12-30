import { BellRing, Info, Lock, RotateCcw, Settings } from 'lucide-react';
import { NOTIFICATION_TEXT, type PushPreferenceCategory } from '@educard/shared';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { NotificationIcon } from '../components/notification-icon';
import {
  usePushPreferences,
  useResetPushPreferences,
  useUpdatePushPreference,
} from '../hooks/use-notifications';
import { useWebPushControl } from '../hooks/use-web-push';
import type { WebPushState } from '../push/web-push';

const BROWSER_TEXT: Record<WebPushState, string> = {
  unsupported: NOTIFICATION_TEXT.DESKTOP_UNSUPPORTED,
  unconfigured: 'Desktop notifications are not available yet.',
  blocked: NOTIFICATION_TEXT.DESKTOP_BLOCKED,
  prompt: 'Get notifications on this computer even when EduCard is not open.',
  off: 'Desktop notifications are off for this browser.',
  on: NOTIFICATION_TEXT.DESKTOP_ON,
};

/** "Desktop notifications" for this browser: turn on (asks permission) or off. */
function BrowserPushCard() {
  const { state, busy, enable, disable } = useWebPushControl();
  const canEnable = state === 'prompt' || state === 'off';
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex flex-row items-start gap-3 space-y-0">
        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600">
          <BellRing className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle className="text-base">This browser</CardTitle>
          <CardDescription className="mt-1">{BROWSER_TEXT[state]}</CardDescription>
        </div>
        {canEnable && (
          <Button size="sm" variant="brand" onClick={() => void enable()} isLoading={busy}>
            {NOTIFICATION_TEXT.DESKTOP_TURN_ON}
          </Button>
        )}
        {state === 'on' && (
          <Button size="sm" variant="outline" onClick={() => void disable()} isLoading={busy}>
            Turn off
          </Button>
        )}
      </CardHeader>
    </Card>
  );
}

interface CategoryRowProps {
  category: PushPreferenceCategory;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
}

function CategoryRow({ category, disabled, onChange }: Readonly<CategoryRowProps>) {
  const id = `push-${category.key}`;
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <NotificationIcon category={category.key} size="sm" />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium text-slate-900">
          {category.label}
        </label>
        {!!category.description && <p className="text-xs text-slate-500">{category.description}</p>}
      </div>
      {category.required ? (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          {NOTIFICATION_TEXT.ALWAYS_ON}
        </span>
      ) : (
        <Switch id={id} checked={category.enabled} disabled={disabled} onCheckedChange={onChange} />
      )}
    </li>
  );
}

/**
 * Notification settings: this browser's desktop notifications, then which categories
 * may push (security alerts are always on). The inbox keeps everything either way.
 */
export default function NotificationSettingsPage() {
  const { data, isLoading, isError, refetch } = usePushPreferences();
  const update = useUpdatePushPreference();
  const reset = useResetPushPreferences();
  const categories = data?.categories ?? [];
  const hasRequired = categories.some((each) => each.required);
  const schoolPushOff = data ? !data.school_push_enabled : false;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={NOTIFICATION_TEXT.SETTINGS_TITLE}
        description={NOTIFICATION_TEXT.PUSH_SECTION_HINT}
        icon={Settings}
      />

      <BrowserPushCard />

      {schoolPushOff && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
          <p>{NOTIFICATION_TEXT.SCHOOL_PUSH_OFF}</p>
        </div>
      )}

      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">{NOTIFICATION_TEXT.PUSH_SECTION}</CardTitle>
          {categories.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => reset.mutate()}
              isLoading={reset.isPending}
            >
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
              {NOTIFICATION_TEXT.RESET_DEFAULTS}
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0 pb-2">
          {isLoading && (
            <div className="space-y-2 px-4 pb-4">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          )}
          {isError && (
            <div className="px-4 pb-6 text-center">
              <p className="text-sm text-slate-600">{NOTIFICATION_TEXT.UPDATE_ERROR}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          )}
          {categories.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {categories.map((category) => (
                <CategoryRow
                  key={category.key}
                  category={category}
                  disabled={update.isPending && update.variables?.category === category.key}
                  onChange={(enabled) => update.mutate({ category: category.key, enabled })}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {hasRequired && (
        <p className="text-center text-xs text-slate-500">{NOTIFICATION_TEXT.SECURITY_NOTE}</p>
      )}
    </div>
  );
}
