/**
 * What anyone sees after scanning a card's verification QR (no login): the card holder's
 * photo, name, class and school, and whether the card is still valid. A replaced (lost)
 * card or an unknown code shows "Not valid". Uses its own client so a refused code shows
 * here, not as an error toast.
 */
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { CheckCircle2, RotateCw, ShieldX, WifiOff } from 'lucide-react';
import { createIdCardFieldApi } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { API_BASE_URL } from '@/constants/app-config';
import { getMediaUrl } from '@/lib/utils/media-utils';

const verifyApi = createIdCardFieldApi(axios.create({ baseURL: API_BASE_URL }));

function Detail({ label, value }: Readonly<{ label: string; value: string }>) {
  if (!value) {
    return null;
  }
  return (
    <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function NotValid() {
  return (
    <div className="space-y-3 text-center">
      <ShieldX className="text-destructive mx-auto h-12 w-12" aria-hidden />
      <h1 className="text-xl font-semibold">Not valid</h1>
      <p className="text-muted-foreground text-sm">
        This ID card could not be verified. It may have been replaced or cancelled by the school.
      </p>
    </div>
  );
}

function Unavailable({ onRetry, retrying }: Readonly<{ onRetry: () => void; retrying: boolean }>) {
  return (
    <div className="space-y-3 text-center">
      <WifiOff className="text-muted-foreground mx-auto h-12 w-12" aria-hidden />
      <h1 className="text-xl font-semibold">Verification unavailable</h1>
      <p className="text-muted-foreground text-sm">
        The card could not be checked right now. This does not mean it is invalid.
      </p>
      <Button variant="outline" onClick={onRetry} disabled={retrying}>
        <RotateCw className="mr-1 h-4 w-4" aria-hidden />
        Try again
      </Button>
    </div>
  );
}

/**
 * Only a 404 (unknown or replaced code) is "Not valid"; any other failure offers a retry.
 * The answer is never kept (gcTime 0), so every visit shows the card's state right now.
 */
export default function VerifyIdCardPage() {
  const { token = '' } = useParams();
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['public', 'id-card-verify', token],
    queryFn: () => verifyApi.verifyCard(token),
    enabled: Boolean(token),
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });
  const card = data?.data;
  const unknownCode = !token || (axios.isAxiosError(error) && error.response?.status === 404);

  let body;
  if (isLoading) {
    body = <Skeleton className="h-64 w-full" />;
  } else if (isError && !unknownCode) {
    body = <Unavailable onRetry={() => refetch()} retrying={isFetching} />;
  } else if (isError || !card) {
    body = <NotValid />;
  } else {
    body = (
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          {card.photo_url ? (
            <img
              src={getMediaUrl(card.photo_url)}
              alt={card.student_name}
              className="h-32 w-28 rounded-md border object-cover"
            />
          ) : null}
          <h1 className="text-xl font-semibold">{card.student_name}</h1>
          {card.valid ? (
            <p className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Valid ID card
            </p>
          ) : (
            <p className="bg-destructive/10 text-destructive flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium">
              <ShieldX className="h-4 w-4" aria-hidden />
              No longer a student here
            </p>
          )}
        </div>
        <div>
          <Detail label="School" value={card.school_name} />
          <Detail label="Class" value={card.class_name} />
          <Detail label="Admission number" value={card.admission_number} />
          <Detail label="Valid till" value={card.valid_till} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="pt-6">{body}</CardContent>
      </Card>
    </div>
  );
}
