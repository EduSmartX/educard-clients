/**
 * Profile Settings Page
 * Main page for managing user profile with tabbed interface and entrance animations
 */

import { User, Lock, Mail, Phone, MapPin, Users, ShieldQuestion } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/common';
import { useRole } from '@/hooks/use-role';
import { useUserProfile } from '../hooks/queries';
import { ProfilePhotoUpload } from '../components/profile-photo-upload';
import { ProfileInformationForm } from '../components/profile-information-form';
import { PasswordChangeForm } from '../components/password-change-form';
import { LogoutAllDevicesCard } from '../components/logout-all-devices-card';
import { EmailUpdateForm } from '../components/email-update-form';
import { PhoneUpdateForm } from '../components/phone-update-form';
import { AddressUpdateForm } from '../components/address-update-form';
import { SyncProfilesForm } from '../components/sync-profiles-form';
import { SecurityQuestionsForm } from '../components/security-questions-form';
import { MySignatureCard } from '../components/my-signature-card';

/** Profile page; Sync Profiles shows only when other student accounts use this login email. */
export default function ProfilePage() {
  const { isStudent, isAdmin } = useRole();
  const { data: profile } = useUserProfile();
  const canSync = isStudent && !!profile?.can_sync_profiles;
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = useMemo(() => {
    const allowedTabs = canSync
      ? ['profile', 'password', 'security', 'email', 'phone', 'address', 'sync-profiles']
      : ['profile', 'password', 'security', 'email', 'phone', 'address'];
    const requestedTab = searchParams.get('tab') || 'profile';
    return allowedTabs.includes(requestedTab) ? requestedTab : 'profile';
  }, [canSync, searchParams]);

  const handleTabChange = (value: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === 'profile') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', value);
    }
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="space-y-6"
    >
      <PageHeader
        title="Profile Settings"
        description="Manage your personal information, security, and contact details"
      />

      <Card>
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className={`grid h-auto w-full ${canSync ? 'grid-cols-7' : 'grid-cols-6'}`}>
            <TabsTrigger value="profile" className="flex items-center gap-2 py-3">
              <User className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="password" className="flex items-center gap-2 py-3">
              <Lock className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Password</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2 py-3">
              <ShieldQuestion className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Security</span>
            </TabsTrigger>
            <TabsTrigger value="email" className="flex items-center gap-2 py-3">
              <Mail className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Email</span>
            </TabsTrigger>
            <TabsTrigger value="phone" className="flex items-center gap-2 py-3">
              <Phone className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Phone</span>
            </TabsTrigger>
            <TabsTrigger value="address" className="flex items-center gap-2 py-3">
              <MapPin className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Address</span>
            </TabsTrigger>
            {canSync && (
              <TabsTrigger value="sync-profiles" className="flex items-center gap-2 py-3">
                <Users className="h-4 w-4" />
                <span className="sr-only sm:not-sr-only">Sync Profiles</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="profile" className="mt-6 space-y-6">
            {!isStudent && <ProfilePhotoUpload />}
            <ProfileInformationForm />
            {/* The school admin only, for now */}
            {isAdmin && <MySignatureCard name={profile?.full_name} />}
          </TabsContent>

          <TabsContent value="password" className="mt-6 space-y-6">
            <PasswordChangeForm />
            <LogoutAllDevicesCard />
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <SecurityQuestionsForm />
          </TabsContent>

          <TabsContent value="email" className="mt-6">
            <EmailUpdateForm />
          </TabsContent>

          <TabsContent value="phone" className="mt-6">
            <PhoneUpdateForm />
          </TabsContent>

          <TabsContent value="address" className="mt-6">
            <AddressUpdateForm />
          </TabsContent>

          {canSync && (
            <TabsContent value="sync-profiles" className="mt-6">
              <SyncProfilesForm />
            </TabsContent>
          )}
        </Tabs>
      </Card>
    </motion.div>
  );
}
