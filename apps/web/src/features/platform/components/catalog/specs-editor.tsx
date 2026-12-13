import { Plus, Trash2 } from 'lucide-react';
import { nextKey, type SpecDraft } from '../../utils/product-form';
import { ConsoleButton as Button, ConsoleInput as Input } from '../console';

interface SpecsEditorProps {
  specs: SpecDraft[];
  onChange: (specs: SpecDraft[]) => void;
}

/** Display-only facts (material, size chart, ...) as name / value rows. */
export function SpecsEditor({ specs, onChange }: Readonly<SpecsEditorProps>) {
  const update = (key: string, patch: Partial<SpecDraft>) =>
    onChange(specs.map((spec) => (spec.key === key ? { ...spec, ...patch } : spec)));

  return (
    <div className="space-y-2">
      {specs.map((spec) => (
        <div key={spec.key} className="flex gap-2">
          <Input
            placeholder="Name (e.g. Material)"
            value={spec.name}
            onChange={(event) => update(spec.key, { name: event.target.value })}
            aria-label="Specification name"
          />
          <Input
            placeholder="Value (e.g. PVC, 0.76 mm)"
            value={spec.value}
            onChange={(event) => update(spec.key, { value: event.target.value })}
            aria-label="Specification value"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Remove specification"
            onClick={() => onChange(specs.filter((item) => item.key !== spec.key))}
          >
            <Trash2 className="h-4 w-4 text-slate-500" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...specs, { key: nextKey(), name: '', value: '' }])}
      >
        <Plus className="mr-1 h-4 w-4" /> Add specification
      </Button>
    </div>
  );
}
