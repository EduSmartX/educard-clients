/**
 * An announcement's attached files as download chips (admin and recipient detail pages).
 */
import { ExternalLink, Paperclip } from 'lucide-react';
import type { AnnouncementAttachment } from '@educard/shared';
import { formatFileSize } from '@/lib/utils';

export function AnnouncementAttachments({
  attachments,
}: Readonly<{ attachments: AnnouncementAttachment[] }>) {
  if (attachments.length === 0) {
    return null;
  }
  return (
    <section className="space-y-3 border-t pt-5">
      <h2 className="text-sm font-semibold text-slate-800">Attachments</h2>
      <div className="flex flex-wrap gap-2">
        {attachments.map((attachment) => (
          <a
            key={attachment.public_id}
            href={attachment.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            <Paperclip className="h-4 w-4" />
            <span className="max-w-[16rem] truncate">{attachment.file_name}</span>
            <span className="text-xs text-slate-400">{formatFileSize(attachment.file_size)}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ))}
      </div>
    </section>
  );
}
