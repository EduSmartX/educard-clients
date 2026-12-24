/**
 * React Query hooks for exams
 */

import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import {
  fetchExamSessions,
  fetchExamSession,
  fetchExams,
  fetchExam,
  fetchMarksOverview,
  type MarksOverviewParams,
} from '../api/exams-api';
import type { ExamSessionListParams, ExamListParams } from '@educard/shared';

// Exam Sessions

export function useExamSessions(params?: ExamSessionListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.exams.sessions(params),
    queryFn: () => fetchExamSessions(params),
  });
}

export function useExamSession(publicId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.exams.session(publicId),
    queryFn: () => fetchExamSession(publicId!),
    enabled: !!publicId,
  });
}

// Exams (Subject + Session combination)

export function useExams(params?: ExamListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.exams.all(params),
    queryFn: () => fetchExams(params),
  });
}

export function useExam(publicId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.exams.detail(publicId),
    queryFn: () => fetchExam(publicId!),
    enabled: !!publicId,
  });
}

// Marks Overview
export function useMarksOverview(params: MarksOverviewParams | null) {
  return useQuery({
    queryKey: QUERY_KEYS.exams.marksOverview(params),
    queryFn: () => fetchMarksOverview(params!),
    enabled: !!params?.session_id && !!params?.class_id,
  });
}
