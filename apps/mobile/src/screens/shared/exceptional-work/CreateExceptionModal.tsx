import { extractApiError } from '@educard/shared';
import { useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  X,
  Calendar,
  Briefcase,
  PartyPopper,
  Check,
  Plus,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { useClasses } from '@/features/classes';
import { useTeacherManagementContext } from '@/features/leave';
import { useToast } from '@/lib/toast-context';

import { DatePickerModal } from './DatePickerModal';
import { createCalendarException } from './exceptional-work-api';
import { modalStyles } from './exceptional-work-styles';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';

type ClassOption = { public_id: string; display_name?: string; name?: string };

function ClassSelectionGrid({
  classes,
  selectedClasses,
  onToggle,
}: Readonly<{
  classes: ClassOption[];
  selectedClasses: string[];
  onToggle: (classId: string) => void;
}>) {
  return (
    <View style={modalStyles.field}>
      <Text style={modalStyles.fieldLabel}>Select Classes *</Text>
      <View style={modalStyles.classesGrid}>
        {classes.length === 0 ? (
          <Text style={modalStyles.noClassesText}>No classes available</Text>
        ) : (
          classes.map(cls => (
            <TouchableOpacity
              key={cls.public_id}
              style={[
                modalStyles.classChip,
                selectedClasses.includes(cls.public_id) &&
                  modalStyles.classChipSelected,
              ]}
              onPress={() => onToggle(cls.public_id)}
            >
              <Text
                style={[
                  modalStyles.classChipText,
                  selectedClasses.includes(cls.public_id) &&
                    modalStyles.classChipTextSelected,
                ]}
              >
                {cls.display_name || cls.name}
              </Text>
              {selectedClasses.includes(cls.public_id) && (
                <Check size={14} color="#0d9488" />
              )}
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}

type OverrideType = 'FORCE_WORKING' | 'FORCE_HOLIDAY';

function ExceptionTypeSelector({
  value,
  onChange,
}: Readonly<{
  value: OverrideType;
  onChange: (value: OverrideType) => void;
}>) {
  const isWorking = value === 'FORCE_WORKING';
  const isHoliday = value === 'FORCE_HOLIDAY';
  return (
    <View style={modalStyles.field}>
      <Text style={modalStyles.fieldLabel}>Exception Type *</Text>
      <View style={modalStyles.typeSelector}>
        <TouchableOpacity
          style={[
            modalStyles.typeOption,
            isWorking && modalStyles.typeOptionSelectedWorking,
          ]}
          onPress={() => onChange('FORCE_WORKING')}
        >
          <Briefcase size={18} color={isWorking ? '#0d9488' : '#9ca3af'} />
          <Text
            style={[
              modalStyles.typeOptionText,
              isWorking && modalStyles.typeOptionTextWorking,
            ]}
          >
            Force Working Day
          </Text>
          {isWorking && <Check size={16} color="#0d9488" />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            modalStyles.typeOption,
            isHoliday && modalStyles.typeOptionSelectedHoliday,
          ]}
          onPress={() => onChange('FORCE_HOLIDAY')}
        >
          <PartyPopper size={18} color={isHoliday ? '#dc2626' : '#9ca3af'} />
          <Text
            style={[
              modalStyles.typeOptionText,
              isHoliday && modalStyles.typeOptionTextHoliday,
            ]}
          >
            Force Holiday
          </Text>
          {isHoliday && <Check size={16} color="#dc2626" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const SWITCH_TRACK_COLOR = { false: '#e5e7eb', true: '#99f6e4' };

function ScopeSwitch({
  label,
  value,
  onValueChange,
  onHint,
  offHint,
}: Readonly<{
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  onHint: string;
  offHint: string;
}>) {
  return (
    <View style={modalStyles.field}>
      <View style={modalStyles.switchRow}>
        <Text style={modalStyles.fieldLabel}>{label}</Text>
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={SWITCH_TRACK_COLOR}
          thumbColor={value ? '#0d9488' : '#9ca3af'}
        />
      </View>
      <Text style={modalStyles.switchHint}>{value ? onHint : offHint}</Text>
    </View>
  );
}

interface CreateExceptionModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  classScopedOnly?: boolean;
}

export function CreateExceptionModal({
  visible,
  onClose,
  onSuccess,
  classScopedOnly = false,
}: Readonly<CreateExceptionModalProps>) {
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [overrideType, setOverrideType] =
    useState<OverrideType>('FORCE_WORKING');
  const [reason, setReason] = useState('');
  const [isAllClasses, setIsAllClasses] = useState(!classScopedOnly);
  const [isAllTeachers, setIsAllTeachers] = useState(!classScopedOnly);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  const { data: classesData } = useClasses({ is_active: true });
  const { data: teacherContext } = useTeacherManagementContext(classScopedOnly);

  const classes: ClassOption[] = classScopedOnly
    ? (teacherContext?.class_teacher_for ?? []).map(cls => ({
        public_id: cls.public_id,
        display_name: cls.class_master
          ? `${cls.class_master}-${cls.name}`
          : cls.name,
      }))
    : classesData?.classes || [];

  const createMutation = useMutation({
    mutationFn: createCalendarException,
    onSuccess: () => {
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Exception created successfully',
      });
      resetForm();
      onSuccess();
      onClose();
    },
    onError: (error: unknown) => {
      showToast({
        type: 'error',
        title: 'Error',
        message: extractApiError(error, 'Failed to create exception'),
      });
    },
  });

  const resetForm = () => {
    setSelectedDate(null);
    setOverrideType('FORCE_WORKING');
    setReason('');
    setIsAllClasses(!classScopedOnly);
    setIsAllTeachers(!classScopedOnly);
    setSelectedClasses([]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = () => {
    if (!selectedDate) {
      Alert.alert('Error', 'Please select a date');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Error', 'Please enter a reason');
      return;
    }
    const applyToAllClasses = !classScopedOnly && isAllClasses;
    if (!applyToAllClasses && selectedClasses.length === 0) {
      Alert.alert('Error', 'Please select at least one class');
      return;
    }
    createMutation.mutate({
      date: format(selectedDate, 'yyyy-MM-dd'),
      override_type: overrideType,
      reason: reason.trim(),
      is_applicable_to_all_classes: applyToAllClasses,
      is_applicable_to_all_teachers: classScopedOnly ? false : isAllTeachers,
      classes: applyToAllClasses ? [] : selectedClasses,
    });
  };

  const toggleClassSelection = (classId: string) => {
    setSelectedClasses(prev =>
      prev.includes(classId)
        ? prev.filter(id => id !== classId)
        : [...prev, classId],
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={modalStyles.overlay}>
        <View style={modalStyles.container}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>Add Exception</Text>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            style={modalStyles.body}
            containerStyle={modalStyles.bodyContainer}
            showsVerticalScrollIndicator={false}
          >
            <View style={modalStyles.field}>
              <Text style={modalStyles.fieldLabel}>Date *</Text>
              <TouchableOpacity
                style={modalStyles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Calendar size={18} color="#6b7280" />
                <Text
                  style={[
                    modalStyles.dateButtonText,
                    !selectedDate && modalStyles.dateButtonPlaceholder,
                  ]}
                >
                  {selectedDate
                    ? format(selectedDate, 'EEEE, dd MMMM yyyy')
                    : 'Select date'}
                </Text>
              </TouchableOpacity>
            </View>

            <ExceptionTypeSelector
              value={overrideType}
              onChange={setOverrideType}
            />

            <View style={modalStyles.field}>
              <Text style={modalStyles.fieldLabel}>Reason *</Text>
              <TextInput
                style={modalStyles.textInput}
                placeholder="Enter reason for this exception"
                placeholderTextColor="#9ca3af"
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {!classScopedOnly && (
              <>
                <ScopeSwitch
                  label="Apply to All Classes"
                  value={isAllClasses}
                  onValueChange={setIsAllClasses}
                  onHint="This exception will apply to all classes in the organization."
                  offHint="Select specific classes this exception applies to."
                />

                <ScopeSwitch
                  label="Apply to All Teachers"
                  value={isAllTeachers}
                  onValueChange={setIsAllTeachers}
                  onHint="This exception will apply to all teachers/staff in the organization."
                  offHint="This exception will not apply to teachers/staff attendance."
                />
              </>
            )}

            {(classScopedOnly || !isAllClasses) && (
              <ClassSelectionGrid
                classes={classes}
                selectedClasses={selectedClasses}
                onToggle={toggleClassSelection}
              />
            )}
          </KeyboardAwareScrollView>

          <View style={modalStyles.actions}>
            <TouchableOpacity
              style={modalStyles.cancelActionButton}
              onPress={handleClose}
            >
              <Text style={modalStyles.cancelActionText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                modalStyles.submitButton,
                overrideType === 'FORCE_WORKING'
                  ? modalStyles.submitButtonWorking
                  : modalStyles.submitButtonHoliday,
                createMutation.isPending && modalStyles.dimmed,
              ]}
              onPress={handleSubmit}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <Plus size={18} color="white" />
                  <Text style={modalStyles.submitButtonText}>
                    Create Exception
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <DatePickerModal
        visible={showDatePicker}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setShowDatePicker(false)}
      />
    </Modal>
  );
}
