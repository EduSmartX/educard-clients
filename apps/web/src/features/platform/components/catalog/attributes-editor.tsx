import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { PlatformChoice } from '@educard/shared';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { getMediaUrl } from '@/lib/utils/media-utils';
import {
  ConsoleButton as Button,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
} from '../console';
import { useObjectUrl } from '../../hooks/use-object-url';
import {
  INPUT_TYPE_SELECT,
  emptyAttribute,
  emptyOption,
  type AttributeDraft,
  type OptionDraft,
} from '../../utils/product-form';

interface AttributesEditorProps {
  attributes: AttributeDraft[];
  inputTypes: PlatformChoice[];
  scopes: PlatformChoice[];
  onChange: (attributes: AttributeDraft[]) => void;
}

function ChoiceSelect({
  value,
  options,
  onChange,
  label,
}: Readonly<{
  value: string;
  options: PlatformChoice[];
  onChange: (value: string) => void;
  label: string;
}>) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function OptionRow({
  option,
  onChange,
  onRemove,
}: Readonly<{
  option: OptionDraft;
  onChange: (patch: Partial<OptionDraft>) => void;
  onRemove: () => void;
}>) {
  const picked = useObjectUrl(option.file);
  const preview = picked ?? getMediaUrl(option.image_url);
  return (
    <div className="flex items-center gap-2">
      <label
        className="flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-slate-400 hover:border-violet-400"
        title="Option picture (swatch, template thumbnail)"
      >
        {preview ? (
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-4 w-4" aria-hidden />
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Option picture"
          onChange={(event) => onChange({ file: event.target.files?.[0] ?? null })}
        />
      </label>
      <Input
        placeholder="Value (e.g. s)"
        value={option.value}
        disabled={!!option.id}
        onChange={(event) => onChange({ value: event.target.value })}
        aria-label="Option value"
      />
      <Input
        placeholder="Label (e.g. Small)"
        value={option.display_label}
        onChange={(event) => onChange({ display_label: event.target.value })}
        aria-label="Option label"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Remove option"
        onClick={onRemove}
      >
        <Trash2 className="h-4 w-4 text-slate-500" />
      </Button>
    </div>
  );
}

/** A product's configurable properties (size, colour, template, ...) with their options. */
export function AttributesEditor({
  attributes,
  inputTypes,
  scopes,
  onChange,
}: Readonly<AttributesEditorProps>) {
  const update = (key: string, patch: Partial<AttributeDraft>) =>
    onChange(attributes.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const defaultScope = scopes[scopes.length - 1]?.value ?? 'order';

  return (
    <div className="space-y-4">
      {attributes.map((attribute, index) => {
        const setOptions = (options: OptionDraft[]) => update(attribute.key, { options });
        return (
          <div
            key={attribute.key}
            className="space-y-3 rounded-[8px] border border-l-[3px] border-slate-200 border-l-violet-300 bg-gradient-to-r from-[#faf8ff] to-white p-3.5"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-800">
                Property {index + 1}
                {attribute.display_name ? ` · ${attribute.display_name}` : ''}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-rose-600"
                onClick={() => onChange(attributes.filter((item) => item.key !== attribute.key))}
              >
                <Trash2 className="mr-1 h-4 w-4" /> Remove
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Name</Label>
                <Input
                  value={attribute.display_name}
                  placeholder="Size"
                  onChange={(event) => update(attribute.key, { display_name: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Code</Label>
                <Input
                  value={attribute.code}
                  placeholder="size"
                  disabled={!!attribute.id}
                  onChange={(event) => update(attribute.key, { code: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Type</Label>
                <ChoiceSelect
                  label="Property type"
                  value={attribute.input_type}
                  options={inputTypes}
                  onChange={(value) => update(attribute.key, { input_type: value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Who fills it</Label>
                <ChoiceSelect
                  label="Property scope"
                  value={attribute.scope}
                  options={scopes}
                  onChange={(value) => update(attribute.key, { scope: value })}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id={`required-${attribute.key}`}
                checked={attribute.is_required}
                onCheckedChange={(checked) => update(attribute.key, { is_required: checked })}
              />
              <Label htmlFor={`required-${attribute.key}`}>Required</Label>
            </div>
            {attribute.input_type === INPUT_TYPE_SELECT && (
              <div className="space-y-2 border-t pt-3">
                <Label className="text-xs">Options</Label>
                {attribute.options.map((option) => (
                  <OptionRow
                    key={option.key}
                    option={option}
                    onChange={(patch) =>
                      setOptions(
                        attribute.options.map((item) =>
                          item.key === option.key ? { ...item, ...patch } : item
                        )
                      )
                    }
                    onRemove={() =>
                      setOptions(attribute.options.filter((item) => item.key !== option.key))
                    }
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOptions([...attribute.options, emptyOption()])}
                >
                  <Plus className="mr-1 h-4 w-4" /> Add option
                </Button>
              </div>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        onClick={() => onChange([...attributes, emptyAttribute(defaultScope)])}
      >
        <Plus className="mr-1 h-4 w-4" /> Add property
      </Button>
    </div>
  );
}
