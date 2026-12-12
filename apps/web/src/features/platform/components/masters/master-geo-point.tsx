import { useState } from 'react';
import { ExternalLink, Loader2, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import type { MasterTableSchema } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { geocodePlace } from '@/lib/location-utils';
import { CONSOLE_SECONDARY_BUTTON } from '../console';
import type { MasterValues } from './master-field-input';

/** "Name, District, State, India": the record's name followed by its location fields. */
function placeQuery(table: MasterTableSchema, values: MasterValues) {
  const valueOf = (name: string) => String(values[name] ?? '').trim();
  const ofType = (type: string) =>
    table.fields.filter((field) => field.type === type).map((field) => valueOf(field.name));
  const nameField = table.fields.find((field) => field.name === 'name') ?? table.fields[0];
  return [valueOf(nameField.name), ...ofType('district'), ...ofType('state'), 'India']
    .filter(Boolean)
    .join(', ');
}

interface MasterGeoPointProps {
  table: MasterTableSchema;
  values: MasterValues;
  disabled: boolean;
  onLocate: (latitude: string, longitude: string) => void;
}

/** Fills a master's latitude / longitude from Google, and links to the point on Maps. */
export function MasterGeoPoint({
  table,
  values,
  disabled,
  onLocate,
}: Readonly<MasterGeoPointProps>) {
  const [isLocating, setIsLocating] = useState(false);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!table.geo_point) {
    return null;
  }
  const latitude = String(values[table.geo_point.latitude] ?? '');
  const longitude = String(values[table.geo_point.longitude] ?? '');
  const query = placeQuery(table, values);

  const locate = async () => {
    setIsLocating(true);
    try {
      const place = await geocodePlace(query, apiKey);
      onLocate(place.latitude, place.longitude);
      toast.success(`Centre set to ${place.formattedAddress}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not find this place');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {apiKey && (
        <Button
          type="button"
          className={CONSOLE_SECONDARY_BUTTON}
          onClick={locate}
          disabled={disabled || isLocating}
        >
          {isLocating ? <Loader2 className="animate-spin" aria-hidden /> : <MapPin aria-hidden />}
          Find centre on Google Maps
        </Button>
      )}
      {latitude && longitude && (
        <a
          href={`https://www.google.com/maps?q=${latitude},${longitude}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
        >
          View on map <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      )}
      <p className="text-2xs w-full text-slate-500">Looks up “{query}”.</p>
    </div>
  );
}
