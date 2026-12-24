/**
 * Hook to get teacher's management context
 * Returns information about supervisory and class teacher roles
 * Note: This hook should only be called for teachers, not admins
 */
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS, USER_ROLES } from '@/constants';
import { fetchLeaveManagementContext } from '../api/leave-api';
import { useAuth } from '@/hooks/use-auth';

export interface TeacherManagementContext {
  is_supervisor: boolean;
  subordinate_count: number;
  is_class_teacher: boolean;
  student_count: number;
  class_teacher_for: Array<{
    public_id: string;
    name: string;
    class_master: string | null;
  }>;
  can_review_requests: boolean;
  can_manage_balances: boolean;
  can_manage_allocations: boolean;
}

export function useTeacherManagementContext() {
  const { user } = useAuth();
  const isAdminOrTeacher = user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.TEACHER;

  return useQuery({
    queryKey: [QUERY_KEYS.leave.teacherContext],
    queryFn: async () => {
      const body = await fetchLeaveManagementContext<{ data?: TeacherManagementContext }>();
      return body?.data as TeacherManagementContext;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: isAdminOrTeacher && !user?.force_password_reset,
  });
}
