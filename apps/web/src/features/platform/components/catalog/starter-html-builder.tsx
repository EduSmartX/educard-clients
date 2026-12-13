import { useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage, type PlatformChoice } from '@educard/shared';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { fetchStarterHtml } from '../../api';
import { ConsoleButton as Button, ConsoleInput as Input, ConsoleLabel as Label } from '../console';

const DEFAULT_FIELDS = new Set(['student_name', 'class_name', 'roll_number', 'school_name']);
const EXTRA_LABELS = { photo: 'Student photo', logo: 'School logo', qr: 'QR code' } as const;

interface StarterHtmlBuilderProps {
  cardFields: PlatformChoice[];
  orientation: string;
  onGenerated: (html: string) => void;
}

/** Pick the details to print; EduCard returns starter HTML for the front to edit freely. */
export function StarterHtmlBuilder({
  cardFields,
  orientation,
  onGenerated,
}: Readonly<StarterHtmlBuilderProps>) {
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      cardFields
        .filter((field) => DEFAULT_FIELDS.has(field.value))
        .map((field) => [field.value, ''])
    )
  );
  const [extras, setExtras] = useState({ photo: true, logo: true, qr: false });
  const [isPending, setIsPending] = useState(false);

  const toggle = (field: string, on: boolean) =>
    setChosen((previous) => {
      const next = { ...previous };
      if (on) {
        next[field] = '';
      } else {
        delete next[field];
      }
      return next;
    });

  const generate = async () => {
    setIsPending(true);
    try {
      const order = cardFields.map((field) => field.value);
      const response = await fetchStarterHtml({
        fields: Object.entries(chosen).map(([field, label]) => ({
          field,
          label,
          order: order.indexOf(field),
        })),
        orientation,
        ...extras,
      });
      onGenerated(response.data.html);
      toast.success('Starter HTML added to the front side');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not build the starter HTML'));
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {cardFields.map((field) => {
          const on = field.value in chosen;
          return (
            <div key={field.value} className="flex items-center gap-2 rounded-lg border p-2">
              <Checkbox
                id={`starter-${field.value}`}
                checked={on}
                onCheckedChange={(checked) => toggle(field.value, checked === true)}
              />
              <Label htmlFor={`starter-${field.value}`} className="flex-1">
                {field.label}
              </Label>
              {on && (
                <Input
                  className="h-8 w-28 text-xs"
                  placeholder="Label"
                  value={chosen[field.value]}
                  onChange={(event) =>
                    setChosen((previous) => ({ ...previous, [field.value]: event.target.value }))
                  }
                  aria-label={`Printed label for ${field.label}`}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4">
        {(['photo', 'logo', 'qr'] as const).map((key) => (
          <div key={key} className="flex items-center gap-2">
            <Switch
              id={`starter-extra-${key}`}
              checked={extras[key]}
              onCheckedChange={(checked) =>
                setExtras((previous) => ({ ...previous, [key]: checked }))
              }
            />
            <Label htmlFor={`starter-extra-${key}`}>{EXTRA_LABELS[key]}</Label>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" onClick={generate} disabled={isPending}>
        {isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Wand2 className="mr-2 h-4 w-4" />
        )}
        Build starter HTML
      </Button>
    </div>
  );
}
