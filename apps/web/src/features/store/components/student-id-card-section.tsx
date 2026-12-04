/**
 * The student's ID card as it will print, rendered live from the school's approved design and
 * this student's own details. Only the school admin and the student's class teacher can load
 * it; for anyone else (or while no design is approved) the section stays out of the way.
 */
import type { ReactNode } from 'react';
import { IdCard } from 'lucide-react';
import { InfoPoints } from '@/components/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { COMPANY_NAME } from '@/constants/app-config';
import { CardSidesCarousel } from './card-sides-carousel';
import { MissingCardFields } from './missing-card-fields';
import { useStudentCard } from '../hooks/use-store';

export function StudentIdCardSection({ studentId }: Readonly<{ studentId: string }>) {
  const { data, isLoading, isError } = useStudentCard(studentId);
  const card = data?.data;

  if (isError) {
    return null;
  }

  let body: ReactNode;
  if (isLoading) {
    body = <Skeleton className="h-48 w-full max-w-md" />;
  } else if (card?.available && card.front_preview_url) {
    body = (
      <div className="max-w-md space-y-2">
        <CardSidesCarousel
          frontPath={card.front_preview_url}
          backPath={card.back_preview_url}
          orientation={card.orientation}
          alt="ID card"
        />
        <MissingCardFields card={card} />
        <InfoPoints
          tone="muted"
          items={[
            <>
              Design: <span className="text-foreground font-medium">{card.design_name}</span>
            </>,
            'Filled in from this student’s profile: fix the profile (name, photo, class, …) to change the card.',
          ]}
        />
      </div>
    );
  } else {
    body = (
      <InfoPoints
        tone="muted"
        items={[
          'No ID card design is approved for this student’s class yet.',
          `Choose or send one under Store setup, and ${COMPANY_NAME} will approve it.`,
        ]}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IdCard className="h-5 w-5" aria-hidden />
          ID card preview
        </CardTitle>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
