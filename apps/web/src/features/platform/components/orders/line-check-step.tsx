import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, ExternalLink, IdCard, ListChecks, Loader2, Save, Send } from 'lucide-react';
import { API_ENDPOINTS, cardFieldText, type PlatformLineDetail } from '@educard/shared';
import { Checkbox } from '@/components/ui/checkbox';
import { NavStepButton } from '@/components/ui/nav-step-button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { AuthedImage } from '../common';
import {
  CONSOLE_CARD,
  ConsoleButton as Button,
  ConsoleTextarea as Textarea,
  LabeledSwitch,
  LoadError,
  PillBadge,
  SectionCard,
} from '../console';
import { useLineAction, useLineStudent } from '../../hooks';

/** A printed detail's value; the photo field reports only whether one exists. */
function CardFieldValue({
  value,
  hasPhoto,
}: Readonly<{ value: string; hasPhoto: boolean | null }>) {
  const { text, missing } = cardFieldText(value, hasPhoto);
  return missing ? <em className="text-amber-700">{text}</em> : <>{text}</>;
}

/** Arrow keys move between students, except while typing in a field. */
function useArrowKeys(onPrevious: () => void, onNext: () => void) {
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        onPrevious();
      }
      if (event.key === 'ArrowRight') {
        onNext();
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onPrevious, onNext]);
}

interface LineCheckStepProps {
  orderId: string;
  line: PlatformLineDetail;
  canAct: boolean;
}

/**
 * Step 1: go through each student's card; flag wrong or missing details for the school. A save's
 * answer reads the student on screen from a ref, since the admin may have moved on.
 */
export function LineCheckStep({ orderId, line, canAct }: Readonly<LineCheckStepProps>) {
  const [onlyAttention, setOnlyAttention] = useState(false);
  const listed = useMemo(
    () => (onlyAttention ? line.students.filter((row) => row.needs_attention) : line.students),
    [line.students, onlyAttention]
  );
  const [selected, setSelected] = useState<string | null>(null);
  // Stay on the chosen student while they are in the list; otherwise start at the first.
  const position = Math.max(
    listed.findIndex((row) => row.public_id === selected),
    0
  );
  const currentRow = listed[position] ?? null;
  const current = currentRow?.public_id ?? null;
  const {
    data: student,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useLineStudent(orderId, line.item_id, current);
  const action = useLineAction(orderId, line.item_id);
  const [flags, setFlags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  useEffect(() => {
    setFlags(student?.fields.filter((field) => field.checked).map((field) => field.field) ?? []);
    setNote(student?.note ?? '');
  }, [student]);

  const hasPrevious = position > 0;
  const hasNext = position < listed.length - 1;
  const goTo = (index: number) => {
    const row = listed[index];
    if (row) {
      setSelected(row.public_id);
    }
  };
  const goPrevious = () => hasPrevious && goTo(position - 1);
  const goNext = () => hasNext && goTo(position + 1);
  useArrowKeys(goPrevious, goNext);

  const editable = canAct && line.is_open && !line.cancelled;
  const saveCorrection = (thenNext: boolean) => {
    if (!current) {
      return;
    }
    const submitted = current;
    const nextId = thenNext ? listed[position + 1]?.public_id : undefined;
    action.mutate(
      { action: 'save_correction', student: submitted, fields: flags, note },
      {
        onSuccess: () => {
          // Move on only if the saved student is still the one on screen.
          if (nextId && currentRef.current === submitted) {
            setSelected(nextId);
          }
        },
      }
    );
  };
  const studentPlaceholder =
    isError && !student ? (
      <LoadError what="this student's card" onRetry={() => refetch()} retrying={isFetching} />
    ) : (
      <Skeleton className="h-80 rounded-xl" />
    );

  return (
    <div className="space-y-4">
      {/* Student navigator: one card at a time, Previous / Next. */}
      <div
        className={cn(
          CONSOLE_CARD,
          'flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between'
        )}
      >
        <div className="flex items-center gap-2">
          <NavStepButton
            direction="previous"
            disabled={!hasPrevious}
            onClick={goPrevious}
            aria-label="Previous student"
          />
          <div className="min-w-0 px-2 text-center sm:min-w-[220px]">
            {currentRow ? (
              <>
                <p className="truncate text-sm font-semibold text-slate-900">{currentRow.name}</p>
                <p className="text-3xs flex items-center justify-center gap-1.5 text-slate-500">
                  <span>
                    Student {position + 1} of {listed.length}
                  </span>
                  <span aria-hidden>·</span>
                  <span>Roll {currentRow.roll_number || '—'}</span>
                  <PillBadge label={currentRow.state_label} style={currentRow.state_style} />
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500">Nothing to fix here.</p>
            )}
          </div>
          <NavStepButton
            direction="next"
            disabled={!hasNext}
            onClick={goNext}
            aria-label="Next student"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:justify-end">
          <LabeledSwitch
            id="only-attention"
            label={`Only cards to fix (${line.students.filter((row) => row.needs_attention).length})`}
            checked={onlyAttention}
            onChange={setOnlyAttention}
          />
          {editable && line.counts.drafts > 0 && (
            <Button
              disabled={action.isPending}
              onClick={() => action.mutate({ action: 'send_corrections' })}
            >
              <Send aria-hidden /> Send {line.counts.drafts} correction
              {line.counts.drafts === 1 ? '' : 's'} to school
            </Button>
          )}
        </div>
      </div>

      {line.school_missing.length > 0 && (
        <p className="rounded-[8px] border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          The school&apos;s own details are missing: {line.school_missing.join(', ')}. The school
          fills them in once on the product&apos;s setup page; the proof cannot be sent until then.
        </p>
      )}

      {currentRow && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <SectionCard
            title="Card preview"
            icon={IdCard}
            tone="teal"
            action={
              student?.review_url ? (
                <Button variant="ghost" asChild>
                  <a href={student.review_url} target="_blank" rel="noopener noreferrer">
                    School view <ExternalLink aria-hidden />
                  </a>
                </Button>
              ) : undefined
            }
          >
            {isLoading || !student ? (
              studentPlaceholder
            ) : (
              <div className={cn('grid gap-4', student.sides.length > 1 && 'sm:grid-cols-2')}>
                {student.sides.map((side) => (
                  <div key={side} className="space-y-1">
                    <p className="text-3xs font-semibold tracking-wide text-slate-500 uppercase">
                      {side}
                    </p>
                    <AuthedImage
                      src={`${API_ENDPOINTS.PLATFORM.STORE.LINE_CARD(
                        orderId,
                        line.item_id,
                        student.public_id,
                        side
                      )}?v=${student.version}`}
                      alt={`${student.name} card ${side}`}
                      className="shadow-md"
                    />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Details on the card"
            description={editable ? 'Tick what the school must correct.' : undefined}
            icon={ListChecks}
          >
            {isLoading || !student ? (
              studentPlaceholder
            ) : (
              <div className="space-y-4">
                {student.to_fix.length > 0 && (
                  <p className="text-2xs rounded-[6px] border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                    Waiting for the school to fix: {student.to_fix.join(', ')}
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {student.fields.map((field) => (
                    <label
                      key={field.field}
                      className={cn(
                        'flex items-start gap-2 rounded-[8px] border border-slate-200 p-2 text-xs',
                        field.missing && 'border-amber-300 bg-amber-50',
                        flags.includes(field.field) && 'border-rose-300 bg-rose-50'
                      )}
                    >
                      {editable && (
                        <Checkbox
                          className="mt-0.5"
                          checked={flags.includes(field.field)}
                          onCheckedChange={(checked) =>
                            setFlags((previous) =>
                              checked === true
                                ? [...previous, field.field]
                                : previous.filter((item) => item !== field.field)
                            )
                          }
                        />
                      )}
                      <span className="min-w-0">
                        <span className="text-3xs block text-slate-500">{field.label}</span>
                        <span className="block font-medium break-words text-slate-900">
                          <CardFieldValue value={field.value} hasPhoto={field.has_photo} />
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {editable && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <Textarea
                      rows={2}
                      value={note}
                      placeholder="Note for the school (optional)"
                      onChange={(event) => setNote(event.target.value)}
                      aria-label="Note for the school"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="outline"
                        disabled={action.isPending}
                        onClick={() => saveCorrection(false)}
                      >
                        {action.isPending ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Save aria-hidden />
                        )}
                        Save
                      </Button>
                      <Button
                        disabled={action.isPending || !hasNext}
                        onClick={() => saveCorrection(true)}
                      >
                        Save & next <ChevronRight aria-hidden />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
