/**
 * The header every store screen uses: the app's gradient ScreenHeader in the signed-in
 * user's role colours (the platform gradient for EduCard staff), with a title, an
 * optional subtitle and a right-side action. Icons and text in `right` should be white.
 */
import { getRoleGradient, isPlatformRole } from '@educard/shared';
import type { ReactNode } from 'react';

import { ScreenHeader } from '@/components/ui';
import { PLATFORM_GRADIENT } from '@/features/platform/components/platform-styles';
import { useAuthStore } from '@/lib/auth-store';

interface StoreHeaderProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** Overrides going back, for screens opened from a link (nothing to go back to). */
  onBack?: () => void;
}

export function StoreHeader({
  title,
  subtitle,
  right,
  onBack,
}: Readonly<StoreHeaderProps>) {
  const role = useAuthStore(state => state.user?.role);
  const colors = isPlatformRole(role)
    ? PLATFORM_GRADIENT
    : getRoleGradient(role);
  return (
    <ScreenHeader
      title={title}
      subtitle={subtitle}
      right={right}
      onBack={onBack}
      colors={colors}
    />
  );
}
