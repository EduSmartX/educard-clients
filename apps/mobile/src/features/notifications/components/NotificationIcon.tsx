import { notificationTone } from '@educard/shared';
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
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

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
  size?: number;
}

/** A notification's category as a coloured tile; unknown categories get a plain bell. */
export function NotificationIcon({
  category,
  size = 40,
}: Readonly<NotificationIconProps>) {
  const Icon = CATEGORY_ICONS[category] ?? Bell;
  const tone = notificationTone(category);
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: tone.bg,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon size={size * 0.5} color={tone.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
