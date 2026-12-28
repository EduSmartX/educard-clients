/**
 * The ID card artwork an agent's schools uploaded and where EduCard's design work stands,
 * view only. Admins find the same list as the store catalog's Uploads tab.
 */

import { QueryKeys } from '@educard/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { PlatformDetailScreen } from '@/features/platform';
import { DesignRequestsTab } from '@/features/platform/components/DesignRequestsTab';

const DESIGN_REQUESTS_KEY = QueryKeys.PLATFORM.DESIGN_REQUESTS().slice(0, 3);

export default function PlatformDesignRequestsScreen() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = () => {
    setRefreshing(true);
    void queryClient
      .refetchQueries({ queryKey: DESIGN_REQUESTS_KEY, type: 'active' })
      .finally(() => setRefreshing(false));
  };

  return (
    <PlatformDetailScreen
      title="ID card uploads"
      subtitle="Your schools' own ID card artwork"
      isLoading={false}
      notFound={false}
      notFoundMessage=""
      isRefetching={refreshing}
      onRefresh={refresh}
    >
      <DesignRequestsTab />
    </PlatformDetailScreen>
  );
}
