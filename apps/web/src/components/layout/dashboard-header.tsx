import { Bell, Building2, Settings, LogOut, ChevronDown, Repeat, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { LogoWithText } from '@/components/branding';
import { WarningConfirmationDialog } from '@/components/common/warning-confirmation-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavigate } from 'react-router-dom';
import { ROUTES, SessionSecurityText } from '@/constants';
import { useLogoutAllDevices } from '@/features/profile/hooks/mutations';
import { authApi } from '@/lib/api/auth-api';
import { cn } from '@/lib/utils';
import { getThemeConfig, type HeaderTone } from '@/lib/utils/theme-utils';
import { HeaderSearch, type SearchContext } from '@/components/search';
import { ConsoleTopbar } from './console-topbar';
import { SwitchProfileDialog } from './switch-profile-dialog';

/** Header text and controls for a coloured (dark) or white (light) header bar. */
const HEADER_TONE_CLASSES: Record<HeaderTone, Record<string, string>> = {
  dark: {
    brandText: '!text-white',
    brandOverride:
      '[&_.text-gray-600]:!text-white/70 [&_.text-gray-800]:!text-white [&_.text-teal-600]:!text-white',
    logoRing: 'shadow-lg ring-white/30',
    logoTile: 'bg-white/10 shadow-lg ring-white/20 backdrop-blur-sm',
    logoIcon: 'text-white',
    title: 'text-white',
    search:
      'border-0 bg-white/95 shadow-lg backdrop-blur-sm hover:bg-white focus-within:ring-4 focus-within:ring-white/30',
    iconButton: 'text-white/90 hover:bg-white/15 hover:text-white',
    profileTrigger: 'hover:bg-white/15',
    avatarFallback:
      'bg-gradient-to-br from-white/20 to-white/10 shadow-lg ring-white/30 backdrop-blur-sm',
    chevron: 'text-white/70',
  },
  light: {
    brandText: '',
    brandOverride: '',
    logoRing: 'ring-slate-100',
    logoTile: 'bg-violet-50 ring-violet-100',
    logoIcon: 'text-violet-600',
    title: 'text-slate-900',
    search:
      'border border-slate-200 bg-slate-50 hover:bg-white focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100',
    iconButton: 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
    profileTrigger: 'border border-slate-200 hover:bg-slate-50',
    avatarFallback: 'ring-violet-100',
    chevron: 'text-slate-400',
  },
};

interface DashboardHeaderProps {
  organizationName?: string;
  organizationLabel?: string;
  organizationLogo?: string;
  userName?: string;
  username?: string;
  userAvatar?: string;
  userRole?: string;
  notificationCount?: number;
  showSwitchProfile?: boolean;
  /** Global search for this user; no search box when left out. */
  search?: SearchContext;
}

export function DashboardHeader({
  organizationName = 'Your Organization',
  organizationLabel = 'Organization',
  organizationLogo,
  userName = 'User',
  username,
  userAvatar,
  userRole = 'Administrator',
  notificationCount = 0,
  showSwitchProfile = false,
  search,
}: DashboardHeaderProps) {
  const navigate = useNavigate();
  const theme = getThemeConfig(userRole);
  const tone = HEADER_TONE_CLASSES[theme.headerTone];
  const [isSwitchProfileOpen, setIsSwitchProfileOpen] = useState(false);
  const [isLogoutAllOpen, setIsLogoutAllOpen] = useState(false);
  const logoutAllMutation = useLogoutAllDevices();

  const handleLogout = async () => {
    await authApi.logout();

    // Broadcast logout to all other tabs
    window.localStorage.setItem('logout-event', Date.now().toString());
    window.localStorage.removeItem('logout-event');

    // Navigate to login & prevent back-button returning to this page
    window.location.href = ROUTES.AUTH.LOGIN;
  };

  const profileMenu = (
    <DropdownMenuContent
      align="end"
      className="mt-2 w-60 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl"
    >
      <DropdownMenuLabel className="px-2 pb-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br',
              theme.avatarGradient
            )}
          >
            <span className="text-sm font-bold text-white">{userName.charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{userName}</p>
            {!!username && <p className="font-mono text-xs text-slate-400">@{username}</p>}
            <p className="text-xs text-slate-500">{userRole}</p>
          </div>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator className="-mx-2 bg-slate-100" />
      <DropdownMenuItem
        onClick={() => navigate(ROUTES.PROFILE)}
        className="mx-0 my-1 cursor-pointer rounded-xl px-3 py-2.5"
      >
        <Settings className="mr-3 h-4 w-4 text-slate-500" />
        <span className="font-medium">Profile Settings</span>
      </DropdownMenuItem>
      <DropdownMenuSeparator className="-mx-2 bg-slate-100" />
      {showSwitchProfile && (
        <>
          <DropdownMenuItem
            onClick={() => setIsSwitchProfileOpen(true)}
            className="mx-0 my-1 cursor-pointer rounded-xl px-3 py-2.5"
          >
            <Repeat className="mr-3 h-4 w-4 text-slate-500" />
            <span className="font-medium">Switch Profile</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="-mx-2 bg-slate-100" />
        </>
      )}
      <DropdownMenuItem
        onClick={() => setIsLogoutAllOpen(true)}
        className="mx-0 my-1 cursor-pointer rounded-xl px-3 py-2.5 text-amber-700 focus:bg-amber-50 focus:text-amber-700"
      >
        <ShieldAlert className="mr-3 h-4 w-4" />
        <span className="font-medium">{SessionSecurityText.BUTTON}</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={handleLogout}
        className="mx-0 my-1 cursor-pointer rounded-xl px-3 py-2.5 text-rose-600 focus:bg-rose-50 focus:text-rose-600"
      >
        <LogOut className="mr-3 h-4 w-4" />
        <span className="font-medium">Logout</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  // "Log out of all devices" asks first: it also signs out this browser.
  const logoutAllDialog = (
    <WarningConfirmationDialog
      open={isLogoutAllOpen}
      onOpenChange={setIsLogoutAllOpen}
      onConfirm={() => logoutAllMutation.mutate()}
      title={SessionSecurityText.CONFIRM_TITLE}
      description={SessionSecurityText.CONFIRM_DESCRIPTION}
      confirmButtonText={SessionSecurityText.CONFIRM_BUTTON}
      cancelButtonText={SessionSecurityText.CANCEL_BUTTON}
      isLoading={logoutAllMutation.isPending}
    />
  );

  if (theme.layout === 'console') {
    return (
      <header className={cn('sticky top-0 z-30', theme.headerBg, theme.headerShadow)}>
        <ConsoleTopbar
          userName={userName}
          userRole={userRole}
          userAvatar={userAvatar}
          notificationCount={notificationCount}
          menu={profileMenu}
          search={search}
        />
        {logoutAllDialog}
      </header>
    );
  }

  return (
    <header className={cn('sticky top-0 z-30', theme.headerBg, theme.headerShadow)}>
      <div className="flex h-16 items-center sm:h-18">
        {/* Logo (desktop only) */}
        <div className="hidden w-64 flex-shrink-0 items-center gap-3 px-6 lg:flex">
          <LogoWithText size="md" textClassName={tone.brandText} className={tone.brandOverride} />
        </div>

        {/* Organization Info */}
        <div className="flex items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
          {organizationLogo ? (
            <img
              src={organizationLogo}
              alt={organizationName}
              className={cn(
                'h-10 w-10 flex-shrink-0 rounded-xl bg-white object-cover ring-2 sm:h-11 sm:w-11 lg:h-12 lg:w-12',
                tone.logoRing
              )}
            />
          ) : (
            <div
              className={cn(
                'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ring-2 sm:h-11 sm:w-11 lg:h-12 lg:w-12',
                tone.logoTile
              )}
            >
              <Building2 className={cn('h-5 w-5 sm:h-6 sm:w-6', tone.logoIcon)} strokeWidth={1.5} />
            </div>
          )}

          {/* Organization Info - Compact on mobile */}
          <div className="flex min-w-0 flex-col">
            <span
              className={cn(
                'hidden text-[10px] font-semibold tracking-widest uppercase sm:block sm:text-xs',
                theme.subtitleText
              )}
            >
              {organizationLabel}
            </span>
            <span className={cn('truncate text-sm font-bold sm:text-base lg:text-lg', tone.title)}>
              {organizationName}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2 px-4 sm:gap-3 sm:px-6">
          {/* Global search: inline from 1280px, a dialog below */}
          {search && (
            <HeaderSearch
              search={search}
              boxClassName={tone.search}
              iconButtonClassName={tone.iconButton}
            />
          )}

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className={cn('relative h-11 w-11 rounded-xl transition-colors', tone.iconButton)}
          >
            <Bell className="h-5 w-5" strokeWidth={2} />
            {notificationCount > 0 && (
              <span
                className={cn(
                  'absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-[10px] font-bold text-white shadow-lg ring-2',
                  theme.notificationRing
                )}
              >
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </Button>

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex items-center gap-2 rounded-xl px-2 py-2 transition-all sm:gap-3 sm:px-3',
                  tone.profileTrigger
                )}
              >
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={userName}
                    className={cn(
                      'h-9 w-9 rounded-xl object-cover ring-2 sm:h-10 sm:w-10',
                      tone.logoRing
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl ring-2 sm:h-10 sm:w-10',
                      tone.avatarFallback,
                      theme.headerTone === 'light' && cn('bg-gradient-to-br', theme.avatarGradient)
                    )}
                  >
                    <span className="text-sm font-bold text-white">
                      {userName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="hidden text-left lg:block">
                  <p className={cn('text-sm font-semibold', tone.title)}>{userName}</p>
                  <p className={cn('text-xs', theme.subtitleText)}>{userRole}</p>
                </div>
                <ChevronDown className={cn('hidden h-4 w-4 sm:block', tone.chevron)} />
              </button>
            </DropdownMenuTrigger>
            {profileMenu}
          </DropdownMenu>
        </div>
      </div>

      {showSwitchProfile && (
        <SwitchProfileDialog open={isSwitchProfileOpen} onOpenChange={setIsSwitchProfileOpen} />
      )}
      {logoutAllDialog}
    </header>
  );
}
