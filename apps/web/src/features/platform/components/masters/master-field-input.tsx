import {
  INDIA_STATE_NAMES,
  getIndiaDistricts,
  type MasterFieldSchema,
  type MasterRecordValue,
} from '@educard/shared';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toPickerOptions } from '@/lib/location-utils';
import { CONSOLE_INPUT, CONSOLE_TEXTAREA } from '../console';

export type MasterValues = Record<string, MasterRecordValue>;

export const masterInputId = (field: MasterFieldSchema) => `master-${field.name}`;

interface MasterFieldInputProps {
  field: MasterFieldSchema;
  /** Every value of the form: a district reads the state it depends on. */
  values: MasterValues;
  disabled: boolean;
  onChange: (value: MasterRecordValue) => void;
}

/** The input a master field's schema type asks for. */
export function MasterFieldInput({
  field,
  values,
  disabled,
  onChange,
}: Readonly<MasterFieldInputProps>) {
  const id = masterInputId(field);
  const value = values[field.name] ?? '';
  const text = String(value);
  const onText = (event: { target: { value: string } }) => onChange(event.target.value);

  switch (field.type) {
    case 'textarea':
      return (
        <Textarea
          id={id}
          rows={3}
          value={text}
          disabled={disabled}
          onChange={onText}
          className={CONSOLE_TEXTAREA}
        />
      );
    case 'boolean':
      return (
        <Switch id={id} checked={Boolean(value)} disabled={disabled} onCheckedChange={onChange} />
      );
    case 'choice':
      return (
        <Select value={text} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger id={id} className={CONSOLE_INPUT}>
            <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {field.choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value} className="text-xs">
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case 'state':
      return (
        <SearchableSelect
          options={toPickerOptions(INDIA_STATE_NAMES, text)}
          value={text}
          onValueChange={onChange}
          placeholder="Select state"
          searchPlaceholder="Search state..."
          disabled={disabled}
          className={CONSOLE_INPUT}
        />
      );
    case 'district': {
      const state = field.depends_on ? String(values[field.depends_on] ?? '') : '';
      return (
        <SearchableSelect
          options={toPickerOptions(getIndiaDistricts(state), text)}
          value={text}
          onValueChange={onChange}
          placeholder={state ? 'Select district' : 'Select a state first'}
          searchPlaceholder="Search district..."
          disabled={disabled || !state}
          className={CONSOLE_INPUT}
        />
      );
    }
    case 'number':
      return (
        <Input
          id={id}
          type="number"
          step={1}
          value={text}
          disabled={disabled}
          className={CONSOLE_INPUT}
          onChange={(event) =>
            onChange(event.target.value === '' ? '' : Number.parseInt(event.target.value, 10))
          }
        />
      );
    case 'decimal':
      return (
        <Input
          id={id}
          type="number"
          step="any"
          value={text}
          disabled={disabled}
          onChange={onText}
          className={CONSOLE_INPUT}
        />
      );
    default:
      return (
        <Input
          id={id}
          value={text}
          disabled={disabled}
          onChange={onText}
          className={CONSOLE_INPUT}
        />
      );
  }
}
