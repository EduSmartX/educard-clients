/** Icons for the master tables (presentation only: the masters come from the API). Same as the web console. */

import {
  BookOpen,
  Building,
  CalendarDays,
  Database,
  LayoutGrid,
  MapPin,
  Network,
  Printer,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react-native';

const MASTER_ICONS: Record<string, LucideIcon> = {
  classes: LayoutGrid,
  subjects: BookOpen,
  departments: Network,
  'leave-types': CalendarDays,
  'organization-role-types': Building,
  'educard-designations': ShieldCheck,
  territories: MapPin,
  'store-settings': Settings,
  'card-print-profiles': Printer,
};

/** Each directory group's colour, as on the web console. */
export const MASTER_GROUP_COLOURS: Record<string, string> = {
  Academic: '#7c3aed',
  Organization: '#0ea5e9',
  Store: '#f59e0b',
  EduCard: '#0d9488',
};

export const masterIcon = (key: string): LucideIcon =>
  MASTER_ICONS[key] ?? Database;

export const masterGroupColour = (group: string) =>
  MASTER_GROUP_COLOURS[group] ?? '#64748b';
