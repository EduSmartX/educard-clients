/**
 * Shown whenever the API reports a code lock (too many wrong codes), on any screen.
 * The user can answer one of their security questions to unlock early, then request a
 * new code; without questions, or after too many wrong answers, they wait it out.
 */

import {
  codeLockTitle,
  Colors,
  getErrorMessage,
  isCodeLockError,
  onCodeLock,
  type CodeLockEvent,
} from '@educard/shared';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Modal } from '@/components/ui/Modal';
import { securityQuestionsApi } from '@/lib/security-questions';
import { useToast } from '@/lib/toast-context';

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CodeLockModal() {
  const { showToast } = useToast();
  const [event, setEvent] = useState<CodeLockEvent | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    () =>
      onCodeLock(next => {
        setEvent(next);
        setQuestion(next.lock.security_questions[0]?.key ?? '');
        setAnswer('');
        setError('');
      }),
    [],
  );

  const close = () => setEvent(null);

  const unlock = async () => {
    if (!event || !question || !answer.trim()) {
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const message = await securityQuestionsApi.unlock(
        event.identifier,
        question,
        answer,
      );
      showToast({ type: 'success', title: message });
      close();
    } catch (err) {
      // A lock error re-opens this modal with the updated state through onCodeLock.
      if (!isCodeLockError(err)) {
        setError(getErrorMessage(err, 'Could not check the answer.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const lock = event?.lock;
  const canAnswer = !!lock?.can_answer && lock.security_questions.length > 0;

  return (
    <Modal
      visible={!!event}
      onClose={close}
      title={codeLockTitle(lock)}
      message={event?.message}
      variant="warning"
      actions={
        canAnswer
          ? [{ label: 'Wait instead', onPress: close, variant: 'secondary' }]
          : [{ label: 'OK', onPress: close, variant: 'primary' }]
      }
    >
      {lock && (
        <Text style={styles.note}>
          Locked until {formatTime(lock.locked_until)}. An alert was sent to the
          account owner.
        </Text>
      )}
      {canAnswer && (
        <View>
          <Text style={styles.label}>Choose a question</Text>
          {lock.security_questions.map(item => (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.option,
                question === item.key && styles.optionSelected,
              ]}
              onPress={() => setQuestion(item.key)}
            >
              <Text style={styles.optionText}>{item.text}</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.label}>Answer</Text>
          <TextInput
            style={styles.input}
            value={answer}
            onChangeText={setAnswer}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Your answer"
            placeholderTextColor={Colors.gray[400]}
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <TouchableOpacity
            style={[
              styles.unlockButton,
              (!answer.trim() || submitting) && styles.disabled,
            ]}
            disabled={!answer.trim() || submitting}
            onPress={() => void unlock()}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.unlockText}>Unlock</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 13, color: Colors.gray[600], marginBottom: 12 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.gray[700],
    marginTop: 8,
    marginBottom: 6,
  },
  option: {
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  optionSelected: {
    borderColor: Colors.primary[500],
    backgroundColor: Colors.primary[50],
  },
  optionText: { fontSize: 14, color: Colors.gray[800] },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 15,
    color: Colors.gray[900],
  },
  error: { color: Colors.danger[500], fontSize: 13, marginTop: 6 },
  unlockButton: {
    backgroundColor: Colors.primary[600],
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    marginTop: 12,
  },
  disabled: { opacity: 0.5 },
  unlockText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
