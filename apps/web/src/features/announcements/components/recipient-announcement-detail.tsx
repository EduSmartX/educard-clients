/**
 * An announcement as its recipients see it, on its own page: students and parents
 * (`/student/announcements/:id`) and teachers and staff (`/employee/announcements/:id`).
 * The same layout as the admin's detail page, without the delivery internals.
 */
import { ArrowLeft, CalendarDays, Loader2, Megaphone } from 'lucide-react';
import { formatDate, formatDateTime, type AnnouncementAttachment } from '@educard/shared';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DELIVERY_METHOD_LABELS, type DeliveryMethod } from '../types';
import { AnnouncementAttachments } from './announcement-attachments';

/** The fields both recipient APIs (student portal and staff) return for one announcement. */
export interface RecipientAnnouncementView {
  subject: string;
  event_name: string | null;
  event_date: string | null;
  event_note: string | null;
  delivery_methods: DeliveryMethod;
  body_html: string;
  sent_at: string | null;
  sent_by_name: string | null;
  created_at: string;
  attachments: AnnouncementAttachment[];
}

interface RecipientAnnouncementDetailProps {
  data: RecipientAnnouncementView | undefined;
  isLoading: boolean;
  isError: boolean;
  /** The announcements list, for "Back" when the page was opened directly. */
  listPath: string;
}

function InfoItem({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-medium text-slate-800">{value}</p>
    </div>
  );
}

/** Announcement for a recipient; body_html is sanitized to a safe allowlist on the server. */
export function RecipientAnnouncementDetail({
  data,
  isLoading,
  isError,
  listPath,
}: Readonly<RecipientAnnouncementDetailProps>) {
  const navigate = useNavigate();
  // Back to where the user came from (search, dashboard, list); the list when opened directly.
  const goBack = () => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (historyIndex > 0) {
      navigate(-1);
    } else {
      navigate(listPath);
    }
  };
  const backButton = (
    <Button variant="outline" onClick={goBack}>
      <ArrowLeft className="mr-2 h-4 w-4" />
      Back
    </Button>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-6">
        {backButton}
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            This announcement is unavailable.
          </CardContent>
        </Card>
      </div>
    );
  }

  const sentAt = data.sent_at ?? data.created_at;
  const hasEvent = !!(data.event_name || data.event_date);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Announcement" description={formatDate(sentAt)} icon={Megaphone}>
        {backButton}
      </PageHeader>
      <Card>
        <CardHeader className="border-b bg-slate-50/70">
          <CardTitle className="text-lg leading-snug">{data.subject || data.event_name}</CardTitle>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="secondary">{DELIVERY_METHOD_LABELS[data.delivery_methods]}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-7 py-6">
          <section className="grid gap-3 text-sm sm:grid-cols-2">
            <InfoItem label="From" value={data.sent_by_name ?? 'School'} />
            <InfoItem label="Sent on" value={formatDateTime(sentAt)} />
          </section>

          {hasEvent && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-800">Event</h2>
              <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                {data.event_name && <span className="font-medium">{data.event_name}</span>}
                {data.event_date && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(data.event_date)}
                  </span>
                )}
              </p>
            </section>
          )}

          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-slate-800">Message</h2>
            {data.body_html ? (
              <div
                className="prose prose-sm max-w-none text-slate-700"
                dangerouslySetInnerHTML={{ __html: data.body_html }}
              />
            ) : (
              <p className="text-sm text-slate-500">No message content.</p>
            )}
          </section>

          {data.event_note && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-800">Note</h2>
              <p className="text-sm whitespace-pre-line text-slate-700">{data.event_note}</p>
            </section>
          )}

          <AnnouncementAttachments attachments={data.attachments ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
