import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardSidebar, type SidebarSection } from './dashboard-sidebar';
import { getThemeConfig } from '@/lib/utils/theme-utils';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  children: ReactNode;
  sidebarSections: SidebarSection[];
  userRole?: string;
  /** Whether the user is a supervisor (can manage subordinates) */
  isSupervisor?: boolean;
  /** Whether the user is an admin or the class teacher of at least one class */
  isClassTeacher?: boolean;
  /** Whether the school has an approved ID card design */
  hasApprovedIdCard?: boolean;
}

/** Frame sizes per theme layout; the offsets must match the header height. */
const FRAME_CLASSES = {
  standard: {
    frame: 'h-[calc(100vh-64px)] sm:h-[calc(100vh-72px)]',
    aside: 'shadow-soft w-64 border-slate-100 mt-[64px] sm:mt-[72px]',
    main: 'p-4 sm:p-6 lg:p-8',
    menuButton: 'top-3 left-3 sm:top-4 sm:left-4',
  },
  console: {
    frame: 'h-[calc(100vh-64px)]',
    aside: 'w-[184px] border-slate-200 mt-[64px]',
    main: 'p-3.5 sm:p-6',
    menuButton: 'top-3 left-3',
  },
} as const;

/**
 * DashboardLayout - Provides sidebar navigation for dashboard pages
 * Note: Header is rendered once in ProtectedLayout, not here
 */
export function DashboardLayout({
  children,
  sidebarSections,
  userRole,
  isSupervisor = false,
  isClassTeacher = false,
  hasApprovedIdCard = false,
}: Readonly<DashboardLayoutProps>) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const theme = getThemeConfig(userRole);
  const frame = FRAME_CLASSES[theme.layout];

  return (
    <div className={cn('flex', frame.frame)}>
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 appearance-none border-0 bg-slate-900/30 p-0 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar - Responsive */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 transform overflow-y-auto border-r bg-white transition-transform duration-300 ease-in-out lg:static lg:mt-0 lg:transform-none',
          frame.aside,
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <DashboardSidebar
          sections={sidebarSections}
          onNavigate={() => setIsSidebarOpen(false)}
          userRole={userRole}
          isSupervisor={isSupervisor}
          isClassTeacher={isClassTeacher}
          hasApprovedIdCard={hasApprovedIdCard}
        />
      </aside>

      {/* Mobile Menu Button - Top Left Corner */}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          'fixed z-[60] h-10 w-10 rounded-xl text-white lg:hidden',
          frame.menuButton,
          theme.mobileMenuBg,
          theme.mobileMenuHover,
          theme.mobileMenuShadow
        )}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        {isSidebarOpen ? (
          <X className="h-5 w-5" strokeWidth={2} />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={2} />
        )}
      </Button>

      {/* Main Content - Responsive padding */}
      <main className={cn('min-h-0 min-w-0 flex-1 overflow-y-auto', frame.main)}>{children}</main>
    </div>
  );
}
