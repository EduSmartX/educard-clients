import { useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  LayoutGrid,
  MessageSquareWarning,
  Package,
  School,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  PlatformClass,
  PlatformStudent,
  PlatformSubject,
  PlatformTeacher,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { EmptyState } from '../components/common';
import {
  CONSOLE_CARD,
  CONSOLE_PRIMARY_BUTTON,
  CONSOLE_SECONDARY_BUTTON,
  ConsoleHeader,
  ConsoleTabList,
  type ConsoleTab,
} from '../components/console';
import { AssignAgentDialog } from '../components/organization/assign-agent-dialog';
import {
  OrganizationDecisionDialog,
  type OrganizationDecision,
} from '../components/organization/decision-dialog';
import {
  OrganizationFeedbackTab,
  OrganizationOrdersTab,
} from '../components/organization/organization-activity-tabs';
import { OrganizationOverview } from '../components/organization/organization-overview';
import { SchoolStatusPill } from '../components/organization/school-badges';
import {
  CLASS_COLUMNS,
  STUDENT_COLUMNS,
  SUBJECT_COLUMNS,
  TEACHER_COLUMNS,
} from '../components/organization/school-data-columns';
import { SchoolDataTable } from '../components/organization/school-data-table';
import { useOrganization } from '../hooks';

const TAB_VALUES = [
  'overview',
  'teachers',
  'classes',
  'subjects',
  'students',
  'complaints',
  'orders',
] as const;

/** Tables sit in the same white panel as the Schools list. */
const PANEL = cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4');

export default function OrganizationDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isEducardAdmin } = useRole();
  const { data: organization, isLoading, isError } = useOrganization(id);
  const [decision, setDecision] = useState<OrganizationDecision | null>(null);
  const [assigning, setAssigning] = useState(false);

  const requestedTab = searchParams.get('tab') ?? 'overview';
  const tab = (TAB_VALUES as readonly string[]).includes(requestedTab) ? requestedTab : 'overview';

  // Back to the list as it was (filters kept), else the plain list.
  const goBack = () =>
    routerLocation.key === 'default' ? navigate(ROUTES.PLATFORM.ORGANIZATIONS) : navigate(-1);

  const backButton = (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Schools
      {organization ? ` / ${organization.name}` : ''}
    </button>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-12 w-2/3 rounded-[9px]" />
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {['a', 'b', 'c', 'd'].map((key) => (
            <Skeleton key={key} className="h-[94px] rounded-[9px]" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-[9px]" />
      </div>
    );
  }

  if (isError || !organization) {
    return (
      <div className="space-y-4">
        {backButton}
        <EmptyState
          icon={Building2}
          title="School not found"
          description="It may have been removed, or it is not one of your schools."
          action={
            <Button
              variant="outline"
              className={CONSOLE_SECONDARY_BUTTON}
              onClick={() => navigate(ROUTES.PLATFORM.ORGANIZATIONS)}
            >
              Back to schools
            </Button>
          }
        />
      </div>
    );
  }

  const status = organization.approval_status;
  const place = [organization.city, organization.state].filter(Boolean).join(', ');
  const agent = organization.assigned_agent;
  const { overview } = organization;

  const tabs: ConsoleTab[] = [
    { value: 'overview', label: 'Overview', icon: LayoutGrid },
    { value: 'teachers', label: 'Teachers', icon: Users, count: overview.teachers },
    { value: 'classes', label: 'Classes', icon: School, count: overview.classes },
    { value: 'subjects', label: 'Subjects', icon: BookOpen, count: overview.subjects },
    { value: 'students', label: 'Students', icon: GraduationCap, count: overview.students.added },
    {
      value: 'complaints',
      label: 'Complaints',
      icon: MessageSquareWarning,
      count: overview.feedback.complaints_open,
    },
    { value: 'orders', label: 'Orders', icon: Package, count: overview.orders.total },
  ];

  return (
    <div className="flex flex-col">
      <div className="mb-4">{backButton}</div>

      <div className="mb-[22px]">
        <ConsoleHeader
          title={organization.name}
          icon={Building2}
          description={[
            place,
            organization.territory ? `Territory: ${organization.territory.name}` : 'No territory',
            agent ? `Agent: ${agent.full_name}` : 'No agent assigned',
          ]
            .filter(Boolean)
            .join(' · ')}
        >
          <SchoolStatusPill school={organization} />
          {isEducardAdmin && (
            <>
              <Button
                variant="outline"
                className={CONSOLE_SECONDARY_BUTTON}
                onClick={() => setAssigning(true)}
              >
                <UserCog aria-hidden />
                Agent &amp; territory
              </Button>
              {status !== 'rejected' && (
                <Button
                  variant="outline"
                  className={cn(
                    CONSOLE_SECONDARY_BUTTON,
                    'border-rose-200 text-rose-600 hover:bg-rose-50'
                  )}
                  onClick={() => setDecision('reject')}
                >
                  <XCircle aria-hidden />
                  Reject
                </Button>
              )}
              {status !== 'approved' && (
                <Button className={CONSOLE_PRIMARY_BUTTON} onClick={() => setDecision('approve')}>
                  <CheckCircle2 aria-hidden />
                  Approve
                </Button>
              )}
            </>
          )}
        </ConsoleHeader>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}
      >
        <ConsoleTabList tabs={tabs} className="mb-4" />

        <TabsContent value="overview" className="mt-0">
          <OrganizationOverview organization={organization} />
        </TabsContent>
        <TabsContent value="teachers" className={cn('mt-0', PANEL)}>
          <SchoolDataTable<PlatformTeacher>
            organizationId={id}
            resource="teachers"
            columns={TEACHER_COLUMNS}
            searchPlaceholder="Search teachers by name or employee ID..."
            emptyMessage="No teachers added yet"
            itemLabel="teachers"
          />
        </TabsContent>
        <TabsContent value="classes" className={cn('mt-0', PANEL)}>
          <SchoolDataTable<PlatformClass>
            organizationId={id}
            resource="classes"
            columns={CLASS_COLUMNS}
            searchPlaceholder="Search classes..."
            emptyMessage="No classes created yet"
            itemLabel="classes"
          />
        </TabsContent>
        <TabsContent value="subjects" className={cn('mt-0', PANEL)}>
          <SchoolDataTable<PlatformSubject>
            organizationId={id}
            resource="subjects"
            columns={SUBJECT_COLUMNS}
            searchPlaceholder="Search subjects or classes..."
            emptyMessage="No subjects assigned yet"
            itemLabel="subjects"
          />
        </TabsContent>
        <TabsContent value="students" className={cn('mt-0', PANEL)}>
          <SchoolDataTable<PlatformStudent>
            organizationId={id}
            resource="students"
            columns={STUDENT_COLUMNS}
            searchPlaceholder="Search by name, roll or admission no..."
            emptyMessage="No students added yet"
            itemLabel="students"
          />
        </TabsContent>
        <TabsContent value="complaints" className={cn('mt-0', PANEL)}>
          <OrganizationFeedbackTab organizationId={id} />
        </TabsContent>
        <TabsContent value="orders" className={cn('mt-0', PANEL)}>
          <OrganizationOrdersTab organizationId={id} />
        </TabsContent>
      </Tabs>

      <OrganizationDecisionDialog
        organization={decision ? organization : null}
        decision={decision ?? 'approve'}
        onClose={() => setDecision(null)}
      />

      <AssignAgentDialog
        open={assigning}
        onOpenChange={setAssigning}
        organizationId={id}
        organizationName={organization.name}
        current={agent}
        currentTerritory={organization.territory?.public_id ?? ''}
      />
    </div>
  );
}
