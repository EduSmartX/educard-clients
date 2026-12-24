/**
 * The "Assign" popover for an empty timetable period: a subject (teacher filled in from the
 * subject) or another period type with a coordinator, plus the teacher-conflict warning.
 */
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { formatSlotTime, getInitials } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { AlertTriangle, Plus, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { useSubjects } from '@/features/subjects/hooks/use-subjects';
import { useOrganizationStaffUsers } from '@/hooks/use-supervisors';
import { getErrorMessage, getFieldErrors } from '@/lib/utils/error-handler';
import { ValidationMessages } from '@/constants';
import { useCreateEntry } from '../hooks/mutations';
import { timetableKeys } from '../hooks/queries';
import type { ClassTimetableSlot } from '../types';

const OTHER_PERIOD_TYPE_OPTIONS = [
  { value: 'activity', label: 'Activity' },
  { value: 'club', label: 'Club' },
  { value: 'sports', label: 'Sports' },
  { value: 'assembly', label: 'Assembly' },
  { value: 'event', label: 'Event' },
  { value: 'study_hall', label: 'Study Hall' },
];

/** Shown after a save that the server flagged with teacher conflicts. */
function AssignmentConflictWarning({
  warnings,
  onChangeSubject,
  onKeep,
}: Readonly<{ warnings: string[]; onChangeSubject: () => void; onKeep: () => void }>) {
  return (
    <>
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
        <div className="mb-2 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <span className="text-xs font-bold text-amber-800">Teacher Conflict</span>
        </div>
        {warnings.map((w) => (
          <p key={w} className="text-xs leading-relaxed text-amber-700">
            {w}
          </p>
        ))}
        <p className="mt-2 text-[10px] text-amber-600">
          The assignment was saved. You can keep it or change the subject.
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="h-8 flex-1 text-xs"
          onClick={onChangeSubject}
        >
          Change Subject
        </Button>
        <Button
          size="sm"
          className="h-8 flex-1 bg-amber-600 text-xs text-white hover:bg-amber-700"
          onClick={onKeep}
        >
          Keep Assignment
        </Button>
      </div>
    </>
  );
}

/** The selected subject's teacher, filled in automatically. */
function AutoAssignedTeacher({
  teacher,
}: Readonly<{ teacher: { full_name: string; employee_id?: string | null } | null | undefined }>) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <span className="mb-2 block text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
        Teacher (auto-assigned)
      </span>
      {teacher ? (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8 shadow-sm">
            <AvatarFallback className="bg-indigo-100 text-xs font-bold text-indigo-600">
              {getInitials(teacher.full_name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold text-slate-700">{teacher.full_name}</p>
            <p className="text-[10px] text-slate-400">{teacher.employee_id}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <User className="h-4 w-4" />
          No teacher assigned to this subject
        </div>
      )}
    </div>
  );
}

interface OtherAssignmentFieldsProps {
  staffUsers: { public_id: string; full_name: string; role_display?: string | null }[];
  isStaffLoading: boolean;
  coordinatorId: string;
  onCoordinatorChange: (value: string) => void;
  periodType: string;
  onPeriodTypeChange: (value: string) => void;
  label: string;
  onLabelChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
}

/** Coordinator, type, label and notes for a non-subject ("other") period. */
function OtherAssignmentFields({
  staffUsers,
  isStaffLoading,
  coordinatorId,
  onCoordinatorChange,
  periodType,
  onPeriodTypeChange,
  label,
  onLabelChange,
  notes,
  onNotesChange,
}: Readonly<OtherAssignmentFieldsProps>) {
  const coordinatorOptions = staffUsers.map((user) => ({
    value: user.public_id,
    label: user.role_display ? `${user.full_name} (${user.role_display})` : user.full_name,
  }));

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <div className="space-y-2.5">
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Coordinator
          </span>
          <SearchableSelect
            options={coordinatorOptions}
            value={coordinatorId}
            onValueChange={onCoordinatorChange}
            placeholder={isStaffLoading ? 'Loading staff...' : 'Select coordinator...'}
            searchPlaceholder="Search staff..."
            emptyText="No staff users found"
            className="h-9 text-xs"
            disabled={isStaffLoading}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Type
          </span>
          <SearchableSelect
            options={OTHER_PERIOD_TYPE_OPTIONS}
            value={periodType}
            onValueChange={onPeriodTypeChange}
            placeholder="Choose type..."
            searchPlaceholder="Search types..."
            emptyText="No type found"
            className="h-9 text-xs"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Label
          </span>
          <Input
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
            placeholder="e.g., Lab Preparation"
            className="h-9 text-xs"
            maxLength={60}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Notes (optional)
          </span>
          <Textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Optional details"
            className="min-h-[68px] text-xs"
            maxLength={120}
          />
        </label>
      </div>
    </div>
  );
}

export function AssignmentPopover({
  slot,
  classPublicId,
  onAssigned,
}: Readonly<{
  slot: ClassTimetableSlot;
  classPublicId: string;
  onAssigned: () => void;
}>) {
  const [open, setOpen] = useState(false);
  const [assignmentType, setAssignmentType] = useState<'subject' | 'other'>('subject');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [otherPeriodType, setOtherPeriodType] = useState<string>('activity');
  const [otherLabel, setOtherLabel] = useState<string>('');
  const [otherNotes, setOtherNotes] = useState<string>('');
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState<string>('');
  const [submitError, setSubmitError] = useState<string>('');
  const qc = useQueryClient();

  const resetForm = () => {
    setAssignmentType('subject');
    setSelectedSubjectId('');
    setOtherPeriodType('activity');
    setOtherLabel('');
    setOtherNotes('');
    setSelectedCoordinatorId('');
    setSubmitError('');
  };

  const { data: subjectsData } = useSubjects({
    class_assigned: classPublicId,
    page_size: 100,
  });
  const { data: staffUsers = [], isLoading: isStaffLoading } = useOrganizationStaffUsers();
  const createEntry = useCreateEntry(classPublicId, {
    onSuccess: () => {
      setOpen(false);
      resetForm();
      onAssigned();
    },
    onError: (error) => {
      const fieldErrors = getFieldErrors(error);
      const message =
        fieldErrors.coordinator_public_id ||
        fieldErrors.notes ||
        getErrorMessage(error, 'Unable to save this timetable entry.');
      setSubmitError(message);
      toast.error(message);
    },
  });

  const subjects = subjectsData?.data ?? [];
  const selectedSubject = subjects.find((s) => s.public_id === selectedSubjectId);

  // Warnings returned from the server after a successful save
  const warnings = createEntry.data?.warnings ?? [];
  const hasWarnings = warnings.length > 0;

  const submitSubjectAssignment = () => {
    if (!selectedSubjectId) {
      toast.error(ValidationMessages.SELECT_SUBJECT);
      return;
    }
    createEntry.mutate({
      slot_public_id: slot.public_id,
      day_of_week: slot.day_of_week,
      class_public_id: classPublicId,
      assignment_type: 'subject',
      subject_public_id: selectedSubjectId,
    });
  };

  const submitOtherAssignment = () => {
    if (!otherLabel.trim()) {
      toast.error('Please enter a label for this period.');
      return;
    }
    if (!selectedCoordinatorId) {
      toast.error('Please select a coordinator.');
      return;
    }
    createEntry.mutate({
      slot_public_id: slot.public_id,
      day_of_week: slot.day_of_week,
      class_public_id: classPublicId,
      assignment_type: 'other',
      coordinator_public_id: selectedCoordinatorId,
      other_period_type: otherPeriodType,
      other_label: otherLabel.trim(),
      notes: otherNotes.trim(),
    });
  };

  const handleAssign = () => {
    setSubmitError('');
    if (assignmentType === 'subject') {
      submitSubjectAssignment();
      return;
    }
    submitOtherAssignment();
  };

  const handleDismissWarning = () => {
    // Now invalidate cache so the grid refreshes with the new entry
    qc.invalidateQueries({ queryKey: timetableKeys.classTimetable(classPublicId) });
    setOpen(false);
    resetForm();
    createEntry.reset();
    onAssigned();
  };

  const isAssignmentIncomplete =
    assignmentType === 'subject'
      ? !selectedSubjectId
      : !otherLabel.trim() || !selectedCoordinatorId;

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          createEntry.reset();
          resetForm();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-timetable-cell="true"
          className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-indigo-200/60 bg-indigo-50/30 px-2 py-3 transition-all hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-sm"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100/80">
            <Plus className="h-4 w-4 text-indigo-400" />
          </div>
          <span className="text-[10px] font-medium text-indigo-400">Assign</span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="z-[100] w-80 p-4 shadow-xl"
        side="bottom"
        align="center"
        sideOffset={8}
      >
        <div className="space-y-3">
          {/* ── Warning state (shown after save if teacher conflict) ── */}
          {hasWarnings ? (
            <AssignmentConflictWarning
              warnings={warnings}
              onChangeSubject={() => {
                createEntry.reset();
              }}
              onKeep={handleDismissWarning}
            />
          ) : (
            <>
              {/* ── Normal assignment form ── */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-800">{slot.label}</p>
                  <p className="text-xs text-slate-400">
                    {formatSlotTime(slot.start_time)} – {formatSlotTime(slot.end_time)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              {!!submitError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {submitError}
                </div>
              )}

              <div className="block space-y-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  Assignment Type
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={assignmentType === 'subject' ? 'default' : 'outline'}
                    className="h-8 text-xs"
                    onClick={() => setAssignmentType('subject')}
                  >
                    Subject
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={assignmentType === 'other' ? 'default' : 'outline'}
                    className="h-8 text-xs"
                    onClick={() => setAssignmentType('other')}
                  >
                    Other
                  </Button>
                </div>
              </div>

              {assignmentType === 'subject' ? (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      Subject
                    </span>
                    <SearchableSelect
                      options={subjects.map((sub) => ({
                        value: sub.public_id,
                        label: sub.subject_info.name,
                      }))}
                      value={selectedSubjectId}
                      onValueChange={setSelectedSubjectId}
                      placeholder="Choose a subject…"
                      searchPlaceholder="Search subjects..."
                      emptyText="No subjects configured for this class"
                      className="h-9 text-xs"
                    />
                  </label>

                  {selectedSubject && (
                    <AutoAssignedTeacher teacher={selectedSubject.teacher_info} />
                  )}
                </>
              ) : (
                <OtherAssignmentFields
                  staffUsers={staffUsers}
                  isStaffLoading={isStaffLoading}
                  coordinatorId={selectedCoordinatorId}
                  onCoordinatorChange={setSelectedCoordinatorId}
                  periodType={otherPeriodType}
                  onPeriodTypeChange={setOtherPeriodType}
                  label={otherLabel}
                  onLabelChange={setOtherLabel}
                  notes={otherNotes}
                  onNotesChange={setOtherNotes}
                />
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 flex-1 text-xs"
                  onClick={() => {
                    setOpen(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="h-8 flex-1 bg-indigo-600 text-xs hover:bg-indigo-700"
                  onClick={handleAssign}
                  disabled={createEntry.isPending || isAssignmentIncomplete}
                >
                  {createEntry.isPending ? 'Saving…' : 'Assign'}
                </Button>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
