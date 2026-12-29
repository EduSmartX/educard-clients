/**
 * Organization Settings Page
 * Manage organization information and address, and the school's own ID card details
 * when the school's card design prints any
 */

import { useState } from 'react';
import { Building2, IdCard, MapPin, RotateCw } from 'lucide-react';
import { isRefusedRequestError } from '@educard/shared';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/common';
import { useAuth } from '@/hooks/use-auth';
import { useOrganization } from '../hooks/queries';
import { OrganizationInfoForm } from '../components/organization-info-form';
import { OrganizationAddressForm } from '../components/organization-address-form';
import { SchoolCardDetails } from '@/features/store/components/id-card-fields/school-card-details';
import { useSchoolCardFields } from '@/features/store/hooks/use-id-card-fields';

export default function OrganizationSettingsPage() {
  const [activeTab, setActiveTab] = useState('info');
  const { organization: orgFromStorage } = useAuth();
  const {
    data: organization,
    isLoading,
    isFetching,
    refetch,
  } = useOrganization(orgFromStorage?.public_id);
  // The ID card tab shows when EduCard set up school details for the school's design, or
  // when they could not be loaded (the tab then offers Try again). A loaded empty list
  // hides it, and a hidden tab falls back to Info.
  const cardQuery = useSchoolCardFields('organization');
  const cardLoadFailed =
    cardQuery.isError && !cardQuery.data && !isRefusedRequestError(cardQuery.error);
  const hasCardDetails = Boolean(cardQuery.data?.length) || cardLoadFailed;
  const shownTab = activeTab === 'id-card' && !hasCardDetails ? 'info' : activeTab;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Settings"
        description="Manage your organization information and address details"
        actions={[
          {
            label: isFetching ? 'Refreshing...' : 'Refresh',
            onClick: () => {
              void refetch();
            },
            icon: RotateCw,
            variant: 'brandOutline',
            disabled: isFetching,
          },
        ]}
      />

      <Card className="overflow-hidden">
        <Tabs value={shownTab} onValueChange={setActiveTab} className="w-full">
          <TabsList
            className={`grid w-full rounded-none border-b bg-gray-50 ${
              hasCardDetails ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <TabsTrigger
              value="info"
              className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-teal-600"
            >
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Organization Info</span>
              <span className="sm:hidden">Info</span>
            </TabsTrigger>
            <TabsTrigger
              value="address"
              className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-teal-600"
            >
              <MapPin className="h-4 w-4" />
              <span className="hidden sm:inline">Address</span>
              <span className="sm:hidden">Address</span>
            </TabsTrigger>
            {hasCardDetails && (
              <TabsTrigger
                value="id-card"
                className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-teal-600"
              >
                <IdCard className="h-4 w-4" />
                <span className="hidden sm:inline">ID Card Details</span>
                <span className="sm:hidden">ID Card</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="info" className="mt-0">
            <OrganizationInfoForm organization={organization} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="address" className="mt-0">
            <OrganizationAddressForm organization={organization} isLoading={isLoading} />
          </TabsContent>

          {hasCardDetails && (
            <TabsContent value="id-card" className="mt-0">
              <SchoolCardDetails framed={false} />
            </TabsContent>
          )}
        </Tabs>
      </Card>
    </div>
  );
}
