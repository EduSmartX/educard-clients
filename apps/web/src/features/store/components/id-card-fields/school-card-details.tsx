/**
 * The school's own details that ID cards print (principal's signature, school code, …),
 * per design: each design has its own fields, shown under the design's name. With
 * `productId` (the product's setup page, in "Details EduCard needs") just that product's
 * designs, needed to publish it; without, any approved design's (Organization settings
 * tab, `framed={false}`). Hidden when none.
 */
import { useState } from 'react';
import { toast } from 'sonner';
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardFieldsByDesign,
  idCardValueFilled,
  type IdCardFieldValue,
  type IdCardValueEntry,
} from '@educard/shared';
import { LoadErrorNotice } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { IdCardFieldInput } from './id-card-field-input';
import {
  useRefreshStore,
  useSaveSchoolCardValue,
  useSchoolCardFields,
} from '../../hooks/use-id-card-fields';

export function SchoolCardDetails({
  framed = true,
  productId,
}: Readonly<{ framed?: boolean; productId?: string }>) {
  const query = useSchoolCardFields('organization', productId);
  const { data: fields, isLoading } = query;
  const saveValue = useSaveSchoolCardValue();
  const refresh = useRefreshStore();
  const [entries, setEntries] = useState<Record<string, IdCardValueEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }
  // A failed load says so (with Retry); only a loaded, empty list hides the section.
  if (query.isError && !fields) {
    return (
      <LoadErrorNotice
        what="the card details"
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  if (!fields?.length) {
    return null;
  }

  const byId = (field: IdCardFieldValue) => field.public_id;
  const changed = changedIdCardEntries(fields, entries, byId);
  const missing = fields.filter(
    (field) => field.is_required && !idCardValueFilled(field, entries[field.public_id])
  );
  const groups = idCardFieldsByDesign(fields);

  const save = async () => {
    setSaving(true);
    const failed: Record<string, string> = {};
    for (const field of fields) {
      const entry = changed[field.public_id];
      if (!entry) {
        continue;
      }
      try {
        await saveValue.mutateAsync({ publicId: field.public_id, entry });
      } catch (error) {
        failed[field.public_id] = getErrorMessage(error);
      }
    }
    void refresh();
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
      {groups.map((group) => (
        <div key={group.design} className="space-y-5">
          {groups.length > 1 && <h4 className="text-sm font-semibold">{group.name}</h4>}
          {group.fields.map((field) => (
            <IdCardFieldInput
              key={field.public_id}
              field={field}
              entry={entries[field.public_id]}
              error={errors[field.public_id]}
              disabled={saving}
              onChange={(entry) => {
                setEntries((current) => ({ ...current, [field.public_id]: entry }));
                setErrors(({ [field.public_id]: _fixed, ...rest }) => rest);
              }}
            />
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-muted-foreground text-sm">
          {missing.length
            ? `Still needed: ${missing
                .map((field) =>
                  groups.length > 1 ? `${field.label} (${field.design_name})` : field.label
                )
                .join(', ')}`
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

  if (productId) {
    return (
      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">
          This product&apos;s ID card design prints these on every student&apos;s card. Fill in the
          ones marked * to publish.
        </p>
        {form}
      </div>
    );
  }

  return (
    <section className={framed ? 'space-y-4' : 'space-y-4 p-6'}>
      <div>
        <h3 className="font-semibold">Details printed on every card</h3>
        <p className="text-muted-foreground max-w-2xl text-sm">
          What your ID card designs print on every student&apos;s card. ID cards cannot be sent for
          approval or printed until the ones marked * are filled in.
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
