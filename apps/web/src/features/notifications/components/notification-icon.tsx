import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CalendarOff,
  Clock,
  CreditCard,
  GraduationCap,
  LifeBuoy,
  Megaphone,
  MessageSquare,
  Package,
  School,
  ShieldAlert,
  ShoppingBag,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { notificationTone } from '@educard/shared';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  announcements: Megaphone,
  homework: BookOpen,
  exams: GraduationCap,
  attendance: CalendarCheck,
  fees: Wallet,
  leave: CalendarOff,
  work_policy: Briefcase,
  timesheets: Clock,
  store_orders: ShoppingBag,
  id_card_approvals: CreditCard,
  support_tickets: LifeBuoy,
  account_security: ShieldAlert,
  school_security: ShieldAlert,
  platform_security: ShieldAlert,
  console_complaints: MessageSquare,
  console_orders: Package,
  console_id_cards: CreditCard,
  console_schools: School,
};

interface NotificationIconProps {
  category: string;
  size?: 'sm' | 'md';
}

/** A notification's category as a coloured tile; unknown categories get a plain bell. */
export function NotificationIcon({ category, size = 'md' }: Readonly<NotificationIconProps>) {
  const Icon = CATEGORY_ICONS[category] ?? Bell;
  const tone = notificationTone(category);
  return (
    <span
      aria-hidden
      className={cn(
        'grid flex-shrink-0 place-items-center rounded-xl',
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
      )}
      style={{ backgroundColor: tone.bg, color: tone.fg }}
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </span>
  );
}
