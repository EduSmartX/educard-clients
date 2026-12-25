/**
 * Security Questions Screen
 * Choose 3 security questions and answers. They let the user unlock verification codes
 * early after too many wrong codes. Answers are sent encrypted and never shown again;
 * saving replaces all three and needs the current password.
 */

import {
  Colors,
  getErrorMessage,
  type SecurityAnswerInput,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldQuestion,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { SearchableSelect } from '@/components/ui';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import { LinearGradient } from '@/lib/linear-gradient';
import { securityQuestionsApi } from '@/lib/security-questions';
import { useToast } from '@/lib/toast-context';
import type { SharedStackNavigation } from '@/navigation/types';

const QUERY_KEY = ['security-questions', 'me'];
const ROW_SLOTS = ['first', 'second', 'third'] as const;
const EMPTY_ROWS: SecurityAnswerInput[] = ROW_SLOTS.map(() => ({
  question: '',
  answer: '',
}));

export default function SecurityQuestionsScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => securityQuestionsApi.get(),
  });
  const [rows, setRows] = useState<SecurityAnswerInput[]>(EMPTY_ROWS);
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const saveMutation = useMutation({
    mutationFn: () => securityQuestionsApi.save(currentPassword, rows),
    onSuccess: response => {
      queryClient.setQueryData(QUERY_KEY, response.data);
      setRows(EMPTY_ROWS);
      setCurrentPassword('');
      showToast({ type: 'success', title: response.message });
    },
    onError: error => {
      setFormError(
        getErrorMessage(error, 'Could not save security questions.'),
      );
    },
  });

  const questions = data?.questions ?? [];
  const selected = questions.filter(item => data?.selected.includes(item.key));
  const chosenKeys = rows.map(row => row.question);

  const updateRow = (index: number, change: Partial<SecurityAnswerInput>) => {
    setRows(current =>
      current.map((row, i) => (i === index ? { ...row, ...change } : row)),
    );
    setFormError('');
  };

  const submit = () => {
    if (rows.some(row => !row.question || row.answer.trim().length < 2)) {
      setFormError(
        'Choose 3 questions and give each an answer of at least 2 characters.',
      );
      return;
    }
    if (new Set(chosenKeys).size !== rows.length) {
      setFormError('Choose 3 different questions.');
      return;
    }
    if (!currentPassword) {
      setFormError('Enter your current password to save.');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#f59e0b', '#d97706', '#b45309']}
        style={styles.gradientBg}
      />
      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid
        extraScrollHeight={20}
        style={styles.flex}
      >
        <Animated.View
          entering={FadeInDown.delay(100).duration(600)}
          style={styles.header}
        >
          <TouchableOpacity
            onPress={() => navigation.canGoBack() && navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.iconBox}>
            <ShieldQuestion size={36} color="#d97706" />
          </View>
          <Text style={styles.headerTitle}>Security Questions</Text>
          <Text style={styles.headerSubtitle}>
            After 5 wrong verification codes, codes are locked for 30 minutes.
            Answering one of these unlocks them straight away.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(200).duration(600)}
          style={styles.formCard}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.primary[500]} />
          ) : selected.length > 0 ? (
            <View style={styles.setBox}>
              <View style={styles.setTitleRow}>
                <CheckCircle2 size={18} color={Colors.success[500]} />
                <Text style={styles.setTitle}>
                  Your security questions are set
                </Text>
              </View>
              {selected.map(item => (
                <Text key={item.key} style={styles.setItem}>
                  • {item.text}
                </Text>
              ))}
            </View>
          ) : (
            <Text style={styles.muted}>
              You have not set security questions yet.
            </Text>
          )}

          <Text style={styles.sectionTitle}>
            {selected.length > 0
              ? 'Replace your questions'
              : 'Choose your questions'}
          </Text>

          {rows.map((row, index) => (
            <View key={ROW_SLOTS[index]} style={styles.row}>
              <SearchableSelect
                label={`Question ${index + 1}`}
                title={`Question ${index + 1}`}
                placeholder="Choose a question"
                value={row.question}
                onValueChange={value => updateRow(index, { question: value })}
                options={questions.map(item => ({
                  value: item.key,
                  label: item.text,
                  disabled:
                    chosenKeys.includes(item.key) && row.question !== item.key,
                }))}
              />
              <TextInput
                style={styles.answerInput}
                placeholder="Answer"
                placeholderTextColor={Colors.gray[400]}
                value={row.answer}
                onChangeText={value => updateRow(index, { answer: value })}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={100}
              />
            </View>
          ))}

          <Text style={styles.inputLabel}>Current Password</Text>
          <View style={styles.inputContainer}>
            <Lock size={20} color={Colors.gray[400]} />
            <TextInput
              style={styles.input}
              placeholder="Enter current password"
              placeholderTextColor={Colors.gray[400]}
              value={currentPassword}
              onChangeText={value => {
                setCurrentPassword(value);
                setFormError('');
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={20} color={Colors.gray[400]} />
              ) : (
                <Eye size={20} color={Colors.gray[400]} />
              )}
            </TouchableOpacity>
          </View>

          {!!formError && <Text style={styles.error}>{formError}</Text>}

          <TouchableOpacity
            onPress={submit}
            disabled={saveMutation.isPending}
            style={styles.submitButton}
          >
            <LinearGradient
              colors={['#f59e0b', '#d97706']}
              style={styles.submitGradient}
            >
              <Text style={styles.submitButtonText}>
                {saveMutation.isPending
                  ? 'Saving...'
                  : 'Save Security Questions'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  flex: { flex: 1 },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
  },
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  header: {
    paddingTop: 50,
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 24,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 28,
    flex: 1,
  },
  setBox: {
    borderWidth: 1,
    borderColor: Colors.success[200],
    backgroundColor: Colors.success[50],
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  setTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  setTitle: { fontSize: 15, fontWeight: '600', color: Colors.gray[800] },
  setItem: { fontSize: 14, color: Colors.gray[600], marginTop: 2 },
  muted: { fontSize: 14, color: Colors.gray[500], marginBottom: 20 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[800],
    marginBottom: 12,
  },
  row: { marginBottom: 16, gap: 8 },
  answerInput: {
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.gray[100],
    paddingHorizontal: 16,
    height: 52,
    fontSize: 16,
    color: Colors.gray[900],
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[700],
    marginBottom: 8,
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.gray[100],
    paddingHorizontal: 16,
    height: 56,
    gap: 12,
  },
  input: { flex: 1, fontSize: 16, color: Colors.gray[900] },
  error: { color: Colors.danger[500], fontSize: 14, marginTop: 12 },
  submitButton: { borderRadius: 16, overflow: 'hidden', marginTop: 20 },
  submitGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  submitButtonText: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
});
