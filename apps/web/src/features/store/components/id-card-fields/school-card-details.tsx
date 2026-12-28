/**
 * The school's own details that every ID card prints (principal's signature, school code,
 * …), as EduCard set them up for this school's design. Cards cannot be sent for proof or
 * printed while a required one is empty. Hidden when the design needs none. Shown in
 * Store setup (in its own card) and as an Organization settings tab (`framed={false}`).
 */
import { useState } from 'react';
import { toast } from 'sonner';
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardValueFilled,
  type IdCardValueEntry,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { IdCardFieldInput } from './id-card-field-input';
import { useSaveSchoolCardValue, useSchoolCardFields } from '../../hooks/use-id-card-fields';

export function SchoolCardDetails({ framed = true }: Readonly<{ framed?: boolean }>) {
  const { data: fields, isLoading } = useSchoolCardFields('organization');
  const saveValue = useSaveSchoolCardValue();
  const [entries, setEntries] = useState<Record<string, IdCardValueEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }
  if (!fields?.length) {
    return null;
  }

  const changed = changedIdCardEntries(fields, entries);
  const missing = fields.filter(
    (field) => field.is_required && !idCardValueFilled(field, entries[field.key])
  );

  const save = async () => {
    setSaving(true);
    const failed: Record<string, string> = {};
    for (const field of fields) {
      const entry = changed[field.key];
      if (!entry) {
        continue;
      }
      try {
        await saveValue.mutateAsync({ publicId: field.public_id, entry });
      } catch (error) {
        failed[field.key] = getErrorMessage(error);
      }
    }
    setSaving(false);
    setErrors(failed);
    setEntries((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key in failed))
    );
    if (Object.keys(failed).length) {
      toast.error('Some details could not be saved.');
    } else {
      toast.success('Card details saved.');
    }
  };

  const form = (
    <div className="space-y-5">
      {fields.map((field) => (
        <IdCardFieldInput
          key={field.public_id}
          field={field}
          entry={entries[field.key]}
          error={errors[field.key]}
          disabled={saving}
          onChange={(entry) => setEntries((current) => ({ ...current, [field.key]: entry }))}
        />
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-muted-foreground text-sm">
          {missing.length
            ? `Still needed: ${missing.map((field) => field.label).join(', ')}`
            : 'All details are filled in.'}
        </p>
        <Button
          type="button"
          disabled={saving || Object.keys(changed).length === 0}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save details'}
        </Button>
      </div>
    </div>
  );

  return (
    <section className={framed ? 'space-y-4' : 'space-y-4 p-6'}>
      <div>
        <h3 className="font-semibold">Details printed on every card</h3>
        <p className="text-muted-foreground max-w-2xl text-sm">
          The same on every student&apos;s card. ID cards cannot be sent for approval or printed
          until the ones marked * are filled in.
        </p>
      </div>
      {framed ? (
        <Card>
          <CardContent className="pt-6">{form}</CardContent>
        </Card>
      ) : (
        form
      )}
    </section>
  );
}
