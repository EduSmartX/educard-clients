import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useCreateEntry } from './mutations';
import { timetableKeys } from './queries';
import type { ClassTimetableSlot } from '../types';
import type { CopySource } from '../components/timetable-grid-utils';

/**
 * Copy mode for the timetable grid: pick a subject, paste it into empty periods, and leave
 * copy mode on Escape or a click outside the grid cells.
 */
export function useTimetableCopy(classPublicId: string) {
  const qc = useQueryClient();
  const copyEntry = useCreateEntry(classPublicId);
  const [copySource, setCopySource] = useState<CopySource | null>(null);

  const handleStartCopy = useCallback((source: CopySource) => {
    setCopySource(source);
    toast.message(`Copying ${source.subjectName}. Click empty slots to paste it.`);
  }, []);

  const handleQuickCopy = useCallback(
    async (slot: ClassTimetableSlot) => {
      if (!copySource?.subjectPublicId) {
        return;
      }

      try {
        const result = await copyEntry.mutateAsync({
          slot_public_id: slot.public_id,
          day_of_week: slot.day_of_week,
          class_public_id: classPublicId,
          subject_public_id: copySource.subjectPublicId,
        });

        if (result.warnings?.length) {
          toast.warning(result.warnings[0] ?? 'Assignment saved with warnings.');
          await qc.invalidateQueries({
            queryKey: timetableKeys.classTimetable(classPublicId),
          });
        }
      } catch {
        // Mutation errors are surfaced by the shared mutation handler.
      }
    },
    [copyEntry, copySource?.subjectPublicId, qc, classPublicId]
  );

  const handleCancelCopy = useCallback(() => {
    setCopySource(null);
  }, []);

  useEffect(() => {
    if (!copySource) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) {
        return;
      }

      if (target.closest('[data-copy-preserve="true"]')) {
        return;
      }

      if (!target.closest('[data-timetable-cell="true"]')) {
        setCopySource(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCopySource(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [copySource]);

  return { copySource, handleStartCopy, handleQuickCopy, handleCancelCopy };
}
