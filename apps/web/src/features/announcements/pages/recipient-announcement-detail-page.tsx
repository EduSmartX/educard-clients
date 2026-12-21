/**
 * One announcement for a teacher or staff member (`/employee/announcements/:id`).
 */
import { useParams } from 'react-router-dom';
import { ROUTES } from '@/constants/app-config';
import { RecipientAnnouncementDetail } from '../components/recipient-announcement-detail';
import { useRecipientAnnouncementDetail } from '../hooks';

export default function RecipientAnnouncementDetailPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError } = useRecipientAnnouncementDetail(id);
  return (
    <RecipientAnnouncementDetail
      data={data}
      isLoading={isLoading}
      isError={isError}
      listPath={ROUTES.EMPLOYEE.ANNOUNCEMENTS}
    />
  );
}
