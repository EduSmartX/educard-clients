import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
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
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { SchoolStatusPill } from '../components/common';
import {
  BackLink,
  CONSOLE_CARD,
  ConsoleButton as Button,
  ConsoleHeader,
  ConsoleTabList,
  EmptyState,
  type ConsoleTab,
} from '../components/console';
import {
  AssignAgentDialog,
  OrganizationDecisionDialog,
  type OrganizationDecision,
} from '../components/organization/organization-dialogs';
import { OrganizationOverview } from '../components/organization/organization-overview';
import {
  OrganizationFeedbackTab,
  SCHOOL_RESOURCES,
  SchoolDataTable,
} from '../components/organization/school-data';
import { OrganizationOrdersTab } from '../components/orders/orders-table';
import { useOrganization } from '../hooks';

const TAB_VALUES = new Set<string>(['overview', ...SCHOOL_RESOURCES, 'complaints', 'orders']);

/** Tables sit in the same white panel as the Schools list. */
const PANEL = cn('mt-0', CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4');

function DetailSkeleton() {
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

/** Organization detail; back goes to the list as it was (filters kept), else the plain list. */
export default function OrganizationDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isEducardAdmin } = useRole();
  const { data: organization, isLoading, isError } = useOrganization(id);
  const [decision, setDecision] = useState<OrganizationDecision | null>(null);
  const [assigning, setAssigning] = useState(false);

  const requestedTab = searchParams.get('tab') ?? 'overview';
  const tab = TAB_VALUES.has(requestedTab) ? requestedTab : 'overview';
  const backLink = (
    <BackLink to={ROUTES.PLATFORM.ORGANIZATIONS} trail={['Schools', organization?.name]} />
  );

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError || !organization) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyState
          icon={Building2}
          title="School not found"
          description="It may have been removed, or it is not one of your schools."
          action={
            <Button variant="outline" onClick={() => navigate(ROUTES.PLATFORM.ORGANIZATIONS)}>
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
      <div className="mb-4">{backLink}</div>

      <ConsoleHeader
        className="mb-[22px]"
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
            <Button variant="outline" onClick={() => setAssigning(true)}>
              <UserCog aria-hidden />
              Agent &amp; territory
            </Button>
            {status !== 'rejected' && (
              <Button variant="destructive" onClick={() => setDecision('reject')}>
                <XCircle aria-hidden />
                Reject
              </Button>
            )}
            {status !== 'approved' && (
              <Button onClick={() => setDecision('approve')}>
                <CheckCircle2 aria-hidden />
                Approve
              </Button>
            )}
          </>
        )}
      </ConsoleHeader>

      <Tabs
        value={tab}
        onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}
      >
        <ConsoleTabList tabs={tabs} className="mb-4" />

        <TabsContent value="overview" className="mt-0">
          <OrganizationOverview organization={organization} />
        </TabsContent>
        {SCHOOL_RESOURCES.map((resource) => (
          <TabsContent key={resource} value={resource} className={PANEL}>
            {/* Keyed by school: another school starts with no open profile, search or page. */}
            <SchoolDataTable key={id} organizationId={id} resource={resource} />
          </TabsContent>
        ))}
        <TabsContent value="complaints" className={PANEL}>
          <OrganizationFeedbackTab organizationId={id} />
        </TabsContent>
        <TabsContent value="orders" className={PANEL}>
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
