import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { HOMEWORK_PRIORITY_OPTIONS, SUBMISSION_TYPE_OPTIONS } from '../types';

const SELECTS = {
  priority: {
    label: 'Priority',
    placeholder: 'Select priority',
    options: HOMEWORK_PRIORITY_OPTIONS,
  },
  submission_type: {
    label: 'Submission Type',
    placeholder: 'Select submission type',
    options: SUBMISSION_TYPE_OPTIONS,
  },
};

/** The Priority or Submission Type picker of a homework form, bound to `name`. */
export function HomeworkOptionSelect<T extends FieldValues>({
  control,
  name,
  kind,
}: Readonly<{ control: Control<T>; name: Path<T>; kind: keyof typeof SELECTS }>) {
  const select = SELECTS[kind];
  return (
    <div className="space-y-2">
      <Label>{select.label}</Label>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <SearchableSelect
            options={select.options.map((opt) => ({ value: opt.value, label: opt.label }))}
            value={field.value}
            onValueChange={field.onChange}
            placeholder={select.placeholder}
          />
        )}
      />
    </div>
  );
}
