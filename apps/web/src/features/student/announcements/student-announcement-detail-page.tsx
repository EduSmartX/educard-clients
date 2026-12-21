/**
 * One announcement for a student or parent (`/student/announcements/:id`).
 */
import { useParams } from 'react-router-dom';
import { ROUTES } from '@/constants/app-config';
import { RecipientAnnouncementDetail } from '@/features/announcements/components/recipient-announcement-detail';
import { useStudentAnnouncementDetail } from './hooks';

export default function StudentAnnouncementDetailPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError } = useStudentAnnouncementDetail(id);
  return (
    <RecipientAnnouncementDetail
      data={data}
      isLoading={isLoading}
      isError={isError}
      listPath={ROUTES.STUDENT.ANNOUNCEMENTS}
    />
  );
}
