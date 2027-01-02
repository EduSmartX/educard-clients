/**
 * Student Detail Screen — shared-stack "StudentDetail"
 * Phone numbers are handled by backend - masked unless user has permission
 */

import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Pencil } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  DetailScreenShell,
  DetailSection,
  DetailRow,
} from '@/components/detail';
import { getMediaUrl } from '@/constants/config';
import { StudentIdCardSection } from '@/features/store/components/StudentIdCardSection';
import { useStudentDetail } from '@/features/students';
import { useAuthStore } from '@/lib/auth-store';
import { canOpenScreen } from '@/navigation/screen-roles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

export default function StudentDetailScreen() {
  const route = useRoute<RouteProp<SharedStackParamList, 'StudentDetail'>>();
  const { id, is_deleted } = route.params;
  const isDeleted = is_deleted === 'true';
  const {
    data: student,
    isLoading,
    isError,
  } = useStudentDetail(id ?? '', isDeleted);
  const navigation = useNavigation<SharedStackNavigation>();
  const role = useAuthStore(state => state.user?.role);
  const canEdit =
    Boolean(student) && !isDeleted && canOpenScreen(role, 'StudentEdit');

  return (
    <DetailScreenShell
      title="Student Details"
      subtitle={student?.full_name ?? '...'}
      isLoading={isLoading}
      isError={isError || !student}
      avatarName={student?.full_name}
      avatarImageUri={getMediaUrl(student?.profile_photo_thumbnail)}
      right={
        canEdit && student ? (
          <Pressable
            style={styles.editButton}
            onPress={() =>
              navigation.navigate('StudentEdit', { id: student.public_id })
            }
            accessibilityRole="button"
            accessibilityLabel="Edit student"
            hitSlop={8}
          >
            <Pencil size={16} color="#fff" />
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        ) : undefined
      }
    >
      {student && !isDeleted ? (
        <Animated.View entering={FadeInDown.delay(50)}>
          <StudentIdCardSection studentId={student.public_id} />
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(100)}>
        <DetailSection title="Personal Info" icon="👤">
          <DetailRow label="Full Name" value={student?.full_name} />
          <DetailRow label="Email" value={student?.user_info?.email} />
          <DetailRow label="Phone" value={student?.user_info?.phone} />
          <DetailRow label="Username" value={student?.user_info?.username} />
          <DetailRow label="Gender" value={student?.user_info?.gender} />
          <DetailRow
            label="Date of Birth"
            value={student?.user_info?.date_of_birth}
          />
          <DetailRow
            label="Blood Group"
            value={student?.user_info?.blood_group}
          />
        </DetailSection>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)}>
        <DetailSection title="Admission" icon="🎓">
          <DetailRow label="Roll Number" value={student?.roll_number} />
          <DetailRow label="Admission No." value={student?.admission_number} />
          <DetailRow label="Admission Date" value={student?.admission_date} />
          <DetailRow
            label="Class"
            value={student?.class_info?.class_master?.name}
          />
          <DetailRow label="Section" value={student?.class_info?.name} />
        </DetailSection>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300)}>
        <DetailSection title="Guardian" icon="👨‍👩‍👦">
          <DetailRow label="Name" value={student?.guardian_name} />
          <DetailRow
            label="Relationship"
            value={student?.guardian_relationship}
          />
        </DetailSection>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400)}>
        <DetailSection title="Address" icon="📍">
          <DetailRow
            label="Street"
            value={student?.user_info?.address?.street_address}
          />
          <DetailRow
            label="Address Line 2"
            value={student?.user_info?.address?.address_line_2}
          />
          <DetailRow label="City" value={student?.user_info?.address?.city} />
          <DetailRow label="State" value={student?.user_info?.address?.state} />
          <DetailRow
            label="Zip Code"
            value={student?.user_info?.address?.zip_code}
          />
          <DetailRow
            label="Country"
            value={student?.user_info?.address?.country}
          />
        </DetailSection>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500)}>
        <DetailSection title="Medical" icon="🏥">
          <DetailRow
            label="Medical Conditions"
            value={student?.medical_conditions}
          />
        </DetailSection>
      </Animated.View>
    </DetailScreenShell>
  );
}

const styles = StyleSheet.create({
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  editText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
