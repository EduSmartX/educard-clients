/**
 * Class pickers (per grade or per section) and the approved class book-set picker.
 */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { APPROVAL_STATUS, type BookSet, type Class } from '@educard/shared';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { useAllClasses } from '@/features/classes/hooks/use-classes';
import { useBookSets } from '../hooks/use-store';
import { ALL_CLASSES, classLabel, formatCurrency } from '../utils/store-format';

const ALL_CLASSES_LABEL = 'All classes (school default)';
const NO_CLASS_LABEL = 'No specific class';
const CLASS_SEARCH_PLACEHOLDER = 'Search classes...';

interface ClassSelectProps {
  value: string;
  onChange: (classPublicId: string) => void;
  /** Offer an "All classes" choice, stored as ALL_CLASSES. */
  allowAllClasses?: boolean;
  placeholder?: string;
}

/**
 * One entry per grade: EduCard stores templates and book sets per grade, so picking any
 * section of "Class 10" means all of Class 10.
 */
export function ClassSelect({
  value,
  onChange,
  allowAllClasses = false,
  placeholder = 'Choose a class',
}: Readonly<ClassSelectProps>) {
  // Every page: a school can have more than 100 class sections.
  const { data, isLoading } = useAllClasses();

  const grades = useMemo(() => {
    const byGrade = new Map<string, Class>();
    for (const section of data?.data ?? []) {
      const grade = section.class_master?.name ?? classLabel(section);
      if (!byGrade.has(grade)) {
        byGrade.set(grade, section);
      }
    }
    return Array.from(byGrade, ([grade, section]) => ({ grade, section }));
  }, [data]);

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }

  const options = [
    ...(allowAllClasses ? [{ value: ALL_CLASSES, label: ALL_CLASSES_LABEL }] : []),
    ...grades.map(({ grade, section }) => ({ value: section.public_id, label: grade })),
  ];
  return (
    <SearchableSelect
      options={options}
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      searchPlaceholder={CLASS_SEARCH_PLACEHOLDER}
    />
  );
}

function SetupHint({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <p className="text-destructive flex items-start gap-2 text-sm">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>
        {children}{' '}
        <Link to={ROUTES.STORE.SETUP} className="underline">
          Open Store Setup
        </Link>
      </span>
    </p>
  );
}

interface SectionSelectProps {
  value: string;
  onChange: (classPublicId: string) => void;
  placeholder?: string;
  /** Offer "No specific class", stored as ALL_CLASSES. */
  allowNone?: boolean;
}

/** One entry per class section (students belong to a section, not a grade). */
export function SectionSelect({
  value,
  onChange,
  placeholder = 'Choose a class',
  allowNone = false,
}: Readonly<SectionSelectProps>) {
  // Every page: a school can have more than 100 class sections.
  const { data, isLoading } = useAllClasses();
  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }
  const options = [
    ...(allowNone ? [{ value: ALL_CLASSES, label: NO_CLASS_LABEL }] : []),
    ...(data?.data ?? []).map((section) => ({
      value: section.public_id,
      label: classLabel(section),
    })),
  ];
  return (
    <SearchableSelect
      options={options}
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      searchPlaceholder={CLASS_SEARCH_PLACEHOLDER}
    />
  );
}

interface BookSetPickerProps {
  value: string;
  onChange: (bookSet: BookSet | undefined) => void;
}

export function BookSetPicker({ value, onChange }: Readonly<BookSetPickerProps>) {
  const { data, isLoading } = useBookSets({ status: APPROVAL_STATUS.APPROVED });
  const bookSets = data?.data ?? [];
  const selected = bookSets.find((set) => set.public_id === value);

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }
  if (bookSets.length === 0) {
    return <SetupHint>No approved book sets yet. Request one for a class first.</SetupHint>;
  }

  return (
    <div className="space-y-2">
      <Label>
        Book set<span className="text-destructive ml-1">*</span>
      </Label>
      <SearchableSelect
        options={bookSets.map((set) => ({
          value: set.public_id,
          label: `${set.class_name} — ${set.name} (${formatCurrency(set.price)})`,
        }))}
        value={value}
        onValueChange={(next) => onChange(bookSets.find((set) => set.public_id === next))}
        placeholder="Choose a class book set"
        searchPlaceholder="Search class or book set..."
      />

      {selected && (
        <ul className="bg-muted/50 max-h-40 space-y-1 overflow-y-auto rounded-md border p-2 text-sm">
          {selected.items.map((book, index) => (
            <li key={`${book.title}-${index}`} className="flex justify-between gap-3">
              <span>
                {book.title}
                {book.quantity > 1 ? ` × ${book.quantity}` : ''}
                {book.subject && <span className="text-muted-foreground"> · {book.subject}</span>}
              </span>
              <span className="text-muted-foreground">{formatCurrency(book.line_total)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
