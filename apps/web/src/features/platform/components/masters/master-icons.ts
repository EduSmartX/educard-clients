/** Icons for the master tables and their groups (presentation only: masters come from the API). */
import {
  BookOpen,
  Building,
  Building2,
  CalendarDays,
  Database,
  LayoutGrid,
  MapPin,
  Network,
  Printer,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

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

const GROUP_ICONS: Record<string, LucideIcon> = {
  Academic: BookOpen,
  Organization: Building2,
  EduCard: ShieldCheck,
  Store: Printer,
};

export const masterIcon = (key: string): LucideIcon => MASTER_ICONS[key] ?? Database;
export const masterGroupIcon = (group: string): LucideIcon => GROUP_ICONS[group] ?? Database;
