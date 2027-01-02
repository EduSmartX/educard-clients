/**
 * The signed-in school admin's digital signature, for profile settings. Draw, type or
 * upload it with the shared FormSignature, then save it here; it is stored on its own,
 * apart from the profile form.
 */
import { createSignatureApi, getErrorMessage } from '@educard/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PenLine } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { apiClient } from '@/api/client';
import {
  FormSignature,
  type SignatureChange,
} from '@/components/forms/FormSignature';
import { getMediaUrl } from '@/constants/config';
import { useToast } from '@/lib/toast-context';

const signatureApi = createSignatureApi(apiClient);
const MY_SIGNATURE_KEY = ['profile', 'my-signature'] as const;

const EMPTY: SignatureChange = { draft: null, file: null, cleared: false };

interface MySignatureCardProps {
  /** Filled in when "Type" is first opened. */
  name?: string;
}

export function MySignatureCard({ name }: Readonly<MySignatureCardProps>) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [change, setChange] = useState<SignatureChange>(EMPTY);
  // A new key resets the input once a change is saved.
  const [version, setVersion] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: MY_SIGNATURE_KEY,
    queryFn: signatureApi.getMine,
  });
  const savedUrl = getMediaUrl(data?.data?.url);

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
    onSuccess: response => {
      void queryClient.invalidateQueries({ queryKey: MY_SIGNATURE_KEY });
      setChange(EMPTY);
      setVersion(value => value + 1);
      showToast({
        type: 'success',
        title: 'Signature',
        message: response.message || 'Signature saved.',
      });
    },
    onError: error => {
      showToast({
        type: 'error',
        title: 'Signature not saved',
        message: getErrorMessage(error, 'Please try again.'),
      });
    },
  });

  const dirty = Boolean(change.draft || change.file || change.cleared);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <PenLine size={18} color="#6366f1" />
        <Text style={styles.title}>Digital Signature</Text>
      </View>
      <Text style={styles.subtitle}>
        Your signature as the school administrator, used on school documents.
      </Text>

      {isLoading ? (
        <ActivityIndicator color="#6366f1" style={styles.loading} />
      ) : (
        <FormSignature
          key={version}
          label="Signature"
          savedUrl={savedUrl}
          defaultName={name}
          disabled={save.isPending}
          onChange={setChange}
          hint="Draw with your finger, type your name, or upload a photo of your signature on white paper."
        />
      )}

      {dirty && (
        <TouchableOpacity
          style={[styles.saveButton, save.isPending && styles.disabled]}
          onPress={() => save.mutate()}
          disabled={save.isPending}
        >
          {save.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveText}>
              {change.draft || change.file
                ? 'Save signature'
                : 'Remove signature'}
            </Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 12,
  },
  loading: { paddingVertical: 24 },
  saveButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
