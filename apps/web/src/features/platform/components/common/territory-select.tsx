import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { PlatformTerritory } from '@educard/shared';
import { MultiSelect } from '@/components/ui/multi-select';
import { ConsoleSearchSelect, type ConsoleSearchOption } from '../console/search-select';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { useTerritories } from '../../hooks/use-platform-queries';

const NONE = '__none__';

const label = (territory: PlatformTerritory) =>
  [territory.name, territory.district, territory.state].filter(Boolean).join(' · ');

/** Admins get a link to define new territories under Master Data. */
function ManageTerritoriesLink() {
  const { isEducardAdmin } = useRole();
  if (!isEducardAdmin) {
    return null;
  }
  return (
    <Link
      to={`${ROUTES.PLATFORM.MASTERS}?master=territories`}
      className="text-xs text-violet-600 hover:underline"
    >
      Manage territories
    </Link>
  );
}

interface TerritorySelectProps {
  /** Territory public id, or '' for none. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/** Pick one EduCard territory from the master (a school sits in one). */
export function TerritorySelect({
  value,
  onChange,
  disabled,
  className,
}: Readonly<TerritorySelectProps>) {
  const { data: territories = [], isLoading } = useTerritories();
  const options: ConsoleSearchOption[] = [
    { value: NONE, label: 'No territory', description: 'Not placed in any territory yet' },
    ...territories.map((territory) => ({
      value: territory.public_id,
      label: territory.name,
      description: [territory.district, territory.state].filter(Boolean).join(' · '),
      keywords: [territory.code],
      leading: <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden />,
    })),
  ];

  return (
    <div className="space-y-1">
      <ConsoleSearchSelect
        aria-label="Territory"
        options={options}
        value={value || NONE}
        onValueChange={(next) => onChange(next === NONE ? '' : next)}
        placeholder={isLoading ? 'Loading territories…' : 'Choose a territory'}
        searchPlaceholder="Search territory, district or state"
        emptyText="No territory matches"
        disabled={disabled}
        className={className}
        icon={<MapPin className="h-3.5 w-3.5" aria-hidden />}
      />
      <ManageTerritoriesLink />
    </div>
  );
}

interface TerritoryMultiSelectProps {
  /** Territory public ids. */
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

/** Pick the territories an agent covers (several allowed). */
export function TerritoryMultiSelect({
  value,
  onChange,
  disabled,
}: Readonly<TerritoryMultiSelectProps>) {
  const { data: territories = [], isLoading } = useTerritories();
  return (
    <div className="space-y-1">
      <MultiSelect
        options={territories.map((territory) => ({
          value: territory.public_id,
          label: label(territory),
        }))}
        value={value}
        onChange={onChange}
        placeholder={isLoading ? 'Loading territories…' : 'Choose territories'}
        searchPlaceholder="Search territory, district or state"
        emptyMessage="No territories yet"
        disabled={disabled}
        maxBadges={3}
        // Console control size: 36px, 6px corners, 12px text.
        className="min-h-9 rounded-[6px] border-slate-200 px-3 text-xs font-normal shadow-none hover:bg-white active:scale-100 [&_svg]:size-3.5"
      />
      <ManageTerritoriesLink />
    </div>
  );
}
