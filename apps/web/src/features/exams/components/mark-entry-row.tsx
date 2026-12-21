/**
 * One student's row on the marks entry page.
 *
 * Memoized: typing in one student's box replaces only that row's entry, and the page passes
 * stable handlers, so the rest of the class does not re-render on each keystroke.
 */
import { memo, type KeyboardEvent } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { StudentAvatar } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';

export interface StudentMarkRow {
  student_id: string;
  student_name: string;
  roll_number: string;
  photo_url?: string | null;
  marks_obtained: string;
  is_absent: boolean;
  marksError?: string;
  hasExistingMarks: boolean;
}

// Upper bound for the number box when the exam has no maximum yet.
const FALLBACK_MAX_MARKS = 999;

interface MarkEntryRowProps {
  entry: StudentMarkRow;
  index: number;
  maxMarks: number;
  passingMarks: number;
  locked: boolean;
  onChange: (index: number, field: keyof StudentMarkRow, value: string | boolean) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>, index: number) => void;
}

function MarkEntryRowView({
  entry,
  index,
  maxMarks,
  passingMarks,
  locked,
  onChange,
  onKeyDown,
}: Readonly<MarkEntryRowProps>) {
  const marks = Number(entry.marks_obtained) || 0;
  const entered = entry.marks_obtained !== '';
  const hasMarks = entered || entry.is_absent;
  const isPass = !entry.is_absent && entered && marks >= passingMarks;
  const isFail = !entry.is_absent && entered && marks < passingMarks;

  return (
    <tr className="hover:bg-gray-50/50">
      <td className="px-4 py-3 text-center text-sm text-gray-500">{index + 1}</td>
      <td className="px-2 py-3">
        <StudentAvatar name={entry.student_name} photoUrl={entry.photo_url} size="md" />
      </td>
      <td className="px-4 py-3">
        <span className="font-mono text-sm text-gray-600">{entry.roll_number || '—'}</span>
      </td>
      <td className="px-4 py-3">
        <span className="font-medium text-gray-900">{entry.student_name}</span>
      </td>
      <td className="px-4 py-3">
        <div className="space-y-1">
          <Input
            type="number"
            min="0"
            max={maxMarks || FALLBACK_MAX_MARKS}
            step="0.5"
            value={entry.marks_obtained}
            onChange={(e) => onChange(index, 'marks_obtained', e.target.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            disabled={entry.is_absent || locked}
            placeholder="0"
            data-marks-row={index}
            className={`h-9 w-28 font-mono ${entry.marksError ? 'border-red-500' : ''}`}
          />
          {!!entry.marksError && <p className="text-xs text-red-500">{entry.marksError}</p>}
        </div>
      </td>
      <td className="px-4 py-3 text-center">
        <Checkbox
          checked={entry.is_absent}
          onCheckedChange={(checked) => onChange(index, 'is_absent', !!checked)}
          disabled={locked}
        />
      </td>
      <td className="px-4 py-3 text-center">
        {entry.is_absent && (
          <Badge variant="outline" className="bg-gray-50 text-gray-500">
            Absent
          </Badge>
        )}
        {isPass && <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-500" />}
        {isFail && <XCircle className="mx-auto h-5 w-5 text-red-400" />}
        {!hasMarks && <span className="text-gray-300">—</span>}
      </td>
    </tr>
  );
}

export const MarkEntryRow = memo(MarkEntryRowView);
