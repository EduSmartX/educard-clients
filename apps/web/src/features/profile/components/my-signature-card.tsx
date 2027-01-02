/**
 * The signed-in school admin's digital signature, for profile settings. Draw, type or
 * upload it with the shared SignatureInput, then save it here; it is stored on its own,
 * apart from the profile form.
 */

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, PenLine } from 'lucide-react';
import { toast } from 'sonner';
import { createSignatureApi, getErrorMessage } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SignatureInput, type SignatureChange } from '@/components/form/signature-input';
import apiClient from '@/lib/api';
import { getMediaUrl } from '@/lib/utils/media-utils';

const signatureApi = createSignatureApi(apiClient);
const MY_SIGNATURE_KEY = ['profile', 'my-signature'] as const;
const EMPTY: SignatureChange = { draft: null, file: null, cleared: false };

interface MySignatureCardProps {
  /** Filled in when "Type" is first opened. */
  name?: string;
}

export function MySignatureCard({ name }: Readonly<MySignatureCardProps>) {
  const queryClient = useQueryClient();
  const [change, setChange] = useState<SignatureChange>(EMPTY);
  // A new key resets the input once a change is saved.
  const [version, setVersion] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: MY_SIGNATURE_KEY,
    queryFn: signatureApi.getMine,
  });
  const savedUrl = getMediaUrl(data?.data?.url) || undefined;

  const save = useMutation({
    mutationFn: async () => {
      if (change.draft) {
        return signatureApi.saveMine({ draft: change.draft });
      }
      if (change.file) {
        return signatureApi.saveMine({ file: change.file });
      }
      return signatureApi.removeMine();
    },
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: MY_SIGNATURE_KEY });
      setChange(EMPTY);
      setVersion((value) => value + 1);
      toast.success(response.message || 'Signature saved.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'The signature was not saved. Please try again.'));
    },
  });

  const dirty = Boolean(change.draft || change.file || change.cleared);
  const removing = !change.draft && !change.file;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-medium">
          <PenLine className="h-4 w-4 text-indigo-600" />
          Digital Signature
        </CardTitle>
        <CardDescription>
          Your signature as the school administrator, used on school documents. Draw it, type your
          name, or upload a photo of your signature on white paper.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : (
          <SignatureInput
            key={version}
            id="my-signature"
            savedUrl={savedUrl}
            defaultName={name}
            disabled={save.isPending}
            onChange={setChange}
          />
        )}
        {dirty && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant={removing ? 'destructive' : 'default'}
              disabled={save.isPending}
              onClick={() => save.mutate()}
            >
              {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {removing ? 'Remove signature' : 'Save signature'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
