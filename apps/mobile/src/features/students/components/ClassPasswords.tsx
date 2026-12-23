/**
 * ClassPasswords - admin and class teachers: every student's password status in a class.
 *
 * Show or replace one student's temporary password, download the class's passwords as
 * Excel (with printable slips) without changing them, or reset the class. Mirrors the web
 * Class Passwords page.
 */

import {
  API_CONFIG,
  Colors,
  ErrorMessages,
  QueryKeys,
  SuccessMessages,
  extractApiError,
  type StudentPasswordStatus,
  type StudentPasswordStatusRow,
  type StudentTemporaryPassword,
} from '@educard/shared';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  Eye,
  KeyRound,
  RotateCcw,
  Share2,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ListHeader } from '@/components/common';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { useClasses } from '@/features/classes/hooks/use-classes';
import type { SharedStackParamList } from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

import {
  classPasswordsFile,
  getClassPasswordStatus,
  getStudentTemporaryPassword,
  setStudentTemporaryPassword,
} from '../api/students-api';

const STATUS: Record<
  StudentPasswordStatus,
  { label: string; color: string; background: string }
> = {
  temporary: { label: 'Temporary', color: '#b45309', background: '#fef3c7' },
  set_by_student: {
    label: 'Set by student',
    color: '#047857',
    background: '#d1fae5',
  },
  not_available: {
    label: 'Not available',
    color: '#be123c',
    background: '#ffe4e6',
  },
};

type Running = 'download' | 'reset' | null;

function StatusPill({ status }: Readonly<{ status: StudentPasswordStatus }>) {
  const style = STATUS[status];
  return (
    <View style={[styles.pill, { backgroundColor: style.background }]}>
      <Text style={[styles.pillText, { color: style.color }]}>
        {style.label}
      </Text>
    </View>
  );
}

function CredentialsModal({
  name,
  credentials,
  isNew,
  onClose,
}: Readonly<{
  name: string;
  credentials: StudentTemporaryPassword | null;
  isNew: boolean;
  onClose: () => void;
}>) {
  const share = () => {
    if (!credentials) {
      return;
    }
    Share.share({
      message: `Login details for ${name}\nUsername: ${credentials.username}\nPassword: ${credentials.temporary_password}\nChange this password when you first log in.`,
    }).catch(() => undefined);
  };

  return (
    <Modal
      visible={!!credentials}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modal}>
          <Text style={styles.modalTitle}>
            {isNew ? 'New temporary password' : 'Temporary password'}
          </Text>
          <Text style={styles.modalSubtitle}>{name}</Text>
          <View style={styles.credentialsBox}>
            <Text style={styles.credentialLabel}>Username</Text>
            <Text style={styles.credentialValue} selectable>
              {credentials?.username}
            </Text>
            <Text style={[styles.credentialLabel, styles.credentialGap]}>
              Password
            </Text>
            <Text style={styles.passwordValue} selectable>
              {credentials?.temporary_password}
            </Text>
          </View>
          <Text style={styles.modalNote}>
            {isNew
              ? 'The student must change it at first login. You can see it again here until they do.'
              : 'Nothing was changed. The student must change it at first login.'}
          </Text>
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.outlineBtn} onPress={share}>
              <Share2 size={16} color={Colors.accent[600]} />
              <Text style={styles.outlineText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={onClose}>
              <Text style={styles.primaryText}>Done</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function StudentRow({
  student,
  busy,
  onShow,
  onNew,
}: Readonly<{
  student: StudentPasswordStatusRow;
  busy: boolean;
  onShow: () => void;
  onNew: () => void;
}>) {
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <View style={styles.rowInfo}>
          <Text style={styles.rowName} numberOfLines={1}>
            {student.full_name}
          </Text>
          <Text style={styles.rowMeta}>
            {student.roll_number ? `Roll ${student.roll_number} · ` : ''}
            {student.username}
          </Text>
        </View>
        <StatusPill status={student.status} />
      </View>
      {student.can_self_reset_password ? (
        <Text style={styles.selfReset}>
          Verified email or mobile: can use Forgot password
        </Text>
      ) : null}
      {student.status === 'temporary' || !student.can_self_reset_password ? (
        <View style={styles.rowActions}>
          {student.status === 'temporary' ? (
            <TouchableOpacity
              style={styles.smallBtn}
              onPress={onShow}
              disabled={busy}
            >
              <Eye size={15} color={Colors.accent[600]} />
              <Text style={styles.smallBtnText}>Show</Text>
            </TouchableOpacity>
          ) : null}
          {student.can_self_reset_password ? null : (
            <TouchableOpacity
              style={styles.smallBtn}
              onPress={onNew}
              disabled={busy}
            >
              <KeyRound size={15} color="#b45309" />
              <Text style={[styles.smallBtnText, styles.newText]}>
                New password
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}
    </View>
  );
}

export function ClassPasswords() {
  const route = useRoute<RouteProp<SharedStackParamList, 'ClassPasswords'>>();
  const queryClient = useQueryClient();
  const { data: classesData, isLoading: classesLoading } = useClasses({
    page_size: API_CONFIG.DROPDOWN_PAGE_SIZE,
  });
  const classes = useMemo(
    () => classesData?.classes ?? [],
    [classesData?.classes],
  );
  const [classId, setClassId] = useState(route.params?.class_id ?? '');
  const [running, setRunning] = useState<Running>(null);
  const [rowBusy, setRowBusy] = useState(false);
  const [shown, setShown] = useState<{
    name: string;
    credentials: StudentTemporaryPassword;
    isNew: boolean;
  } | null>(null);

  useEffect(() => {
    if (!classId && classes.length > 0) {
      setClassId(classes[0].public_id);
    }
  }, [classId, classes]);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: QueryKeys.STUDENTS.PASSWORD_STATUS(classId),
    queryFn: () => getClassPasswordStatus(classId),
    enabled: !!classId,
  });
  const students = data?.students ?? [];
  const resettable = students.filter(s => s.status !== 'set_by_student').length;

  const refresh = () => {
    queryClient
      .invalidateQueries({
        queryKey: QueryKeys.STUDENTS.PASSWORD_STATUS(classId),
      })
      .catch(() => undefined);
  };

  const runFile = async (kind: 'download' | 'reset') => {
    setRunning(kind);
    try {
      const result = await classPasswordsFile(classId, kind);
      if (result.success) {
        showToast(
          'success',
          kind === 'reset'
            ? SuccessMessages.STUDENT.PASSWORDS_RESET
            : SuccessMessages.STUDENT.PASSWORDS_DOWNLOADED,
        );
        if (kind === 'reset') {
          refresh();
        }
      } else {
        showToast('error', result.message);
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setRunning(null);
    }
  };

  const confirmReset = () => {
    Alert.alert(
      'Reset class passwords?',
      `${resettable} student(s) who have not set their own password get a new one, and the passwords you shared before stop working. You will need to share the new file.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            runFile('reset').catch(() => undefined);
          },
        },
      ],
    );
  };

  const show = async (student: StudentPasswordStatusRow) => {
    setRowBusy(true);
    try {
      const credentials = await getStudentTemporaryPassword(
        classId,
        student.public_id,
      );
      setShown({ name: student.full_name, credentials, isNew: false });
    } catch (err) {
      showToast(
        'error',
        extractApiError(err, ErrorMessages.STUDENT.SHOW_TEMP_PASSWORD_FAILED),
      );
    } finally {
      setRowBusy(false);
    }
  };

  const issue = async (student: StudentPasswordStatusRow) => {
    setRowBusy(true);
    try {
      const credentials = await setStudentTemporaryPassword(
        classId,
        student.public_id,
      );
      setShown({ name: student.full_name, credentials, isNew: true });
      refresh();
    } catch (err) {
      showToast(
        'error',
        extractApiError(err, ErrorMessages.STUDENT.SET_TEMP_PASSWORD_FAILED),
      );
    } finally {
      setRowBusy(false);
    }
  };

  const confirmNew = (student: StudentPasswordStatusRow) => {
    Alert.alert(
      'Set a new password?',
      `${student.full_name} has no verified email or mobile number, so they cannot reset it themselves. Their current password stops working and they are signed out on every device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Set new password',
          onPress: () => {
            issue(student).catch(() => undefined);
          },
        },
      ],
    );
  };

  const busy = running !== null;
  const noClasses = !classesLoading && classes.length === 0;

  let list = (
    <LoadingState color={Colors.accent[600]} message="Loading students…" />
  );
  if (noClasses) {
    list = (
      <EmptyState
        icon={<KeyRound size={40} color="#94a3b8" />}
        message="No classes"
        subMessage="Only the school admin and class teachers can manage student passwords."
      />
    );
  } else if (isError) {
    list = (
      <ErrorState
        message={ErrorMessages.STUDENT.PASSWORD_STATUS_FAILED}
        detail={extractApiError(error)}
        onRetry={() => {
          refetch().catch(() => undefined);
        }}
      />
    );
  } else if (classId && !isLoading) {
    list = (
      <FlatList
        data={students}
        keyExtractor={item => item.public_id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch().catch(() => undefined);
            }}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={<KeyRound size={40} color="#94a3b8" />}
            message="This class has no students."
          />
        }
        renderItem={({ item }) => (
          <StudentRow
            student={item}
            busy={rowBusy}
            onShow={() => {
              show(item).catch(() => undefined);
            }}
            onNew={() => confirmNew(item)}
          />
        )}
      />
    );
  }

  const counts = { temporary: 0, set_by_student: 0, not_available: 0 };
  for (const student of students) {
    counts[student.status] += 1;
  }

  return (
    <View style={layoutStyles.container}>
      <ListHeader
        title="Class Passwords"
        subtitle={data?.class_name ?? 'Temporary passwords'}
        role="admin"
      />

      {noClasses ? null : (
        <View style={styles.controls}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {classes.map(cls => {
              const selected = cls.public_id === classId;
              return (
                <TouchableOpacity
                  key={cls.public_id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => setClassId(cls.public_id)}
                  disabled={busy}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {`${cls.class_master?.name ?? ''} - ${cls.name}`.trim()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {students.length > 0 ? (
            <View style={styles.counts}>
              {(Object.keys(STATUS) as StudentPasswordStatus[]).map(status => (
                <View key={status} style={styles.countBox}>
                  <Text style={styles.countValue}>{counts[status]}</Text>
                  <Text
                    style={[styles.countLabel, { color: STATUS[status].color }]}
                  >
                    {STATUS[status].label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.outlineBtn,
                (busy || resettable === 0) && styles.disabled,
              ]}
              onPress={confirmReset}
              disabled={busy || resettable === 0}
            >
              {running === 'reset' ? (
                <ActivityIndicator size="small" color={Colors.accent[600]} />
              ) : (
                <>
                  <RotateCcw size={16} color={Colors.accent[600]} />
                  <Text style={styles.outlineText}>Reset</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (busy || students.length === 0) && styles.disabled,
              ]}
              onPress={() => {
                runFile('download').catch(() => undefined);
              }}
              disabled={busy || students.length === 0}
            >
              {running === 'download' ? (
                <ActivityIndicator size="small" color={Colors.text.inverse} />
              ) : (
                <>
                  <Download size={16} color={Colors.text.inverse} />
                  <Text style={styles.primaryText}>Download Excel</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>
            Download gives the current passwords again and changes nothing. The
            file has a Slips sheet to print. Share it only with the students and
            their parents.
          </Text>
        </View>
      )}

      {list}

      <CredentialsModal
        name={shown?.name ?? ''}
        credentials={shown?.credentials ?? null}
        isNew={shown?.isNew ?? false}
        onClose={() => setShown(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: 16, paddingTop: 12 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  chipSelected: { borderColor: Colors.accent[500], backgroundColor: '#ecfdf5' },
  chipText: { fontSize: 13, color: '#334155' },
  chipTextSelected: { color: Colors.accent[600], fontWeight: '600' },
  counts: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  countBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    paddingVertical: 10,
    alignItems: 'center',
  },
  countValue: { fontSize: 20, fontWeight: '700', color: '#1e293b' },
  countLabel: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10 },
  hint: { fontSize: 12, color: '#64748b', marginTop: 8, marginBottom: 4 },
  listContent: { padding: 16, paddingTop: 8, gap: 10 },
  row: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    padding: 14,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
  rowMeta: { fontSize: 12.5, color: '#64748b', marginTop: 2 },
  selfReset: { fontSize: 12, color: '#2563eb', marginTop: 8 },
  rowActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  smallBtnText: { fontSize: 13, fontWeight: '600', color: Colors.accent[600] },
  newText: { color: '#b45309' },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.accent[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: { fontSize: 15, fontWeight: '600', color: Colors.accent[600] },
  primaryBtn: {
    flex: 1.6,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.accent[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 15, fontWeight: '700', color: Colors.text.inverse },
  disabled: { opacity: 0.5 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modal: { backgroundColor: '#fff', borderRadius: 18, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  modalSubtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  credentialsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },
  credentialLabel: { fontSize: 12, color: '#64748b' },
  credentialGap: { marginTop: 10 },
  credentialValue: { fontSize: 15, color: '#1e293b', fontFamily: 'Courier' },
  passwordValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: 1,
    fontFamily: 'Courier',
  },
  modalNote: { fontSize: 12.5, color: '#64748b', marginTop: 12 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
