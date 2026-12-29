/**
 * Pieces of a design request page shared by the school and the EduCard console: the
 * uploaded artwork, the design notes, the sample cards and the history of every step.
 */
import { useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquareText } from 'lucide-react';
import {
  DESIGN_REQUEST_NOTE_MAX_LENGTH,
  formatDateTime,
  type DesignRequestEvent,
  type IdCardDesignRequest,
  type IdCardDesignRequestDetail,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { cn } from '@/lib/utils';
import { CardPreview } from './card-preview';

/** The school's uploaded front and back, side by side. */
export function DesignRequestArtwork({
  request,
  className,
}: Readonly<{ request: IdCardDesignRequest; className?: string }>) {
  const sides = [
    { label: 'Front', url: request.front_image_url },
    { label: 'Back', url: request.back_image_url },
  ].filter((side) => side.url);
  return (
    <div className={cn('bg-muted/50 grid grid-cols-2 gap-2 p-3', className)}>
      {sides.map((side) => (
        <figure key={side.label} className="min-w-0 space-y-1">
          <img
            src={getMediaUrl(side.url)}
            alt={`${request.name} ${side.label.toLowerCase()}`}
            className="mx-auto max-h-40 w-full rounded object-contain"
            loading="lazy"
          />
          <figcaption className="text-muted-foreground text-center text-[11px]">
            {side.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function DesignNotes({ notes }: Readonly<{ notes: string }>) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareText className="h-4 w-4 text-violet-600" aria-hidden />
          Notes for the designer
        </CardTitle>
      </CardHeader>
      <CardContent>
        {notes ? (
          <p className="text-sm whitespace-pre-line">{notes}</p>
        ) : (
          <p className="text-muted-foreground text-sm">No notes were added.</p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Sample cards rendered with real students, one student at a time and large enough to
 * read: Front / Back on top, Previous / Next to move between students.
 */
export function DesignRequestSamples({
  request,
}: Readonly<{ request: IdCardDesignRequestDetail }>) {
  const [index, setIndex] = useState(0);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const { samples } = request;
  if (samples.length === 0) {
    return null;
  }
  const current = Math.min(index, samples.length - 1);
  const sample = samples[current];
  const hasBack = Boolean(sample.back_preview_url);
  const shown = side === 'back' && hasBack ? 'back' : 'front';
  const portrait = request.design?.orientation === 'portrait';
  const many = samples.length > 1;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-muted inline-flex rounded-lg p-0.5" role="tablist" aria-label="Side">
          {(['front', 'back'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={shown === value}
              disabled={value === 'back' && !hasBack}
              onClick={() => setSide(value)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-medium capitalize transition disabled:opacity-40',
                shown === value
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {value}
            </button>
          ))}
        </div>
        {many && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIndex(current - 1)}
              disabled={current === 0}
            >
              <ChevronLeft className="mr-1 h-4 w-4" aria-hidden />
              Previous
            </Button>
            <span className="text-muted-foreground min-w-14 text-center text-sm tabular-nums">
              {current + 1} of {samples.length}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIndex(current + 1)}
              disabled={current === samples.length - 1}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </div>

      <div className="bg-muted/50 flex justify-center rounded-lg p-4">
        <CardPreview
          key={`${sample.public_id}-${shown}`}
          path={shown === 'back' ? sample.back_preview_url : sample.front_preview_url}
          orientation={request.design?.orientation}
          alt={`Sample card for ${sample.name}, ${shown}`}
          className={portrait ? 'w-56' : 'max-w-xl'}
        />
      </div>
      <p className="text-center text-sm font-medium text-slate-700">
        {sample.name}
        {sample.class_name && (
          <span className="text-muted-foreground font-normal"> · {sample.class_name}</span>
        )}
      </p>
    </div>
  );
}

function eventWho(event: DesignRequestEvent): string {
  const side = event.by_educard ? 'EduCard' : 'School';
  return event.by ? `${event.by} (${side})` : side;
}

interface NoteDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  /** A note must be written before confirming. */
  required?: boolean;
  placeholder?: string;
  isPending?: boolean;
  onConfirm: (note: string) => void;
  onClose: () => void;
}

/** Confirm a step with a note for the other side (required for rejections and changes). */
export function NoteDialog({
  title,
  description,
  confirmLabel,
  required = false,
  placeholder,
  isPending = false,
  onConfirm,
  onClose,
}: Readonly<NoteDialogProps>) {
  const [note, setNote] = useState('');
  const blocked = (required && !note.trim()) || isPending;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="design-request-note">Note{required ? ' *' : ' (optional)'}</Label>
          <Textarea
            id="design-request-note"
            rows={5}
            maxLength={DESIGN_REQUEST_NOTE_MAX_LENGTH}
            placeholder={placeholder}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <p className="text-muted-foreground text-right text-xs">
            {note.length}/{DESIGN_REQUEST_NOTE_MAX_LENGTH}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={blocked} onClick={() => onConfirm(note.trim())}>
            {isPending ? 'Saving…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Every step, newest first, with who took it and any note. */
export function DesignRequestHistory({ history }: Readonly<{ history: DesignRequestEvent[] }>) {
  return (
    <ol className="space-y-3">
      {history.map((event, index) => (
        <li key={`${event.at}-${index}`} className="flex gap-3">
          <span
            className={cn(
              'mt-1.5 h-2 w-2 shrink-0 rounded-full',
              event.by_educard ? 'bg-violet-500' : 'bg-sky-500'
            )}
            aria-hidden
          />
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium">{event.action_label}</p>
            <p className="text-muted-foreground text-xs">
              {eventWho(event)} · {formatDateTime(event.at)}
            </p>
            {event.note && (
              <p className="bg-muted mt-1 rounded-md px-3 py-2 text-sm whitespace-pre-line">
                {event.note}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
