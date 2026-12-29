/**
 * Student Form Component
 * Handles create, edit, and view modes with data prefilling and error handling
 * Following the pattern from teacher-form.tsx
 */

import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { ClassSelectField } from '@/components/form/class-select-field';
import { TextInputField, DateInputField, GenderField, BloodGroupField } from '@/components/form';
import { AddressForm } from '@/components/form/address-form';
import { useCreateStudent, useUpdateStudent, useReactivateStudent } from '../hooks/mutations';
import { useClasses } from '@/features/classes/hooks/use-classes';
import type { Class } from '@/features/classes/types';
import { useSupervisors } from '../hooks/use-supervisors';
import { studentFormSchema, type StudentFormData } from '../schemas/student-form-schema';
import {
  applyFieldErrors,
  isDeletedDuplicateError,
  getDeletedDuplicateMessage,
  getDeletedRecordId,
  getErrorMessage,
} from '@/lib/utils/error-handler';
import { wasErrorToasted } from '@/lib/api';
import type { CreateStudentPayload, Student } from '../types';
import { FormActions } from '@/components/form/form-actions';
import { FormProfilePhoto } from '@/components/form/form-profile-photo';
import { uploadProfilePhotoForUser } from '@/lib/utils/upload-profile-photo';
import { FormMetadata } from '@/components/form/form-metadata';
import { DeletedDuplicateDialog } from '@/components/common';
import { useDeletedDuplicateHandler } from '@/hooks/use-deleted-duplicate-handler';
import {
  CommonUiText,
  ErrorMessages,
  FormPlaceholders,
  RELATIONSHIP,
  RELATIONSHIP_OPTIONS,
  SuccessMessages,
  ToastTitles,
  USER_ROLES,
} from '@/constants';
import { MinimalStudentFields } from './minimal-student-fields';
import {
  getStudentFormValuesFromInitialData,
  scrollToFirstFormError,
  STUDENT_FORM_DEFAULT_VALUES,
  STUDENT_FORM_FIELD_ERROR_MAP,
  transformStudentFormToPayload,
} from '../utils/student-form.utils';
import { STANDARD_FORM_VALIDATION_CONFIG } from '@/lib/utils/form-validation';
import { useAuth } from '@/hooks/use-auth';
import {
  StudentCardDetails,
  type StudentCardDetailsHandle,
} from '@/features/store/components/id-card-fields/student-card-details';

interface StudentFormProps {
  mode: 'create' | 'edit' | 'view';
  studentId?: string;
  initialData?: Student;
  isLoading?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
  onDelete?: () => void;
  /** Shown just above the Basic Information card (e.g. the ID card's missing details). */
  beforeBasicInfo?: React.ReactNode;
}

/**
 * Creating while a picked photo is still being checked would leave it out. A teacher
 * creating a student only sees the classes they are class teacher of. Picking a class
 * fills in its class teacher as supervisor, and the other fields open once a class is
 * picked. Every error gets a toast with its reason; the fields it names are also marked
 * inline and scrolled to.
 */
export function StudentForm({
  mode,
  studentId,
  initialData,
  isLoading: isLoadingData,
  onSuccess,
  onCancel,
  onDelete: _onDelete,
  beforeBasicInfo,
}: Readonly<StudentFormProps>) {
  const [useQuickAdd, setUseQuickAdd] = useState(false);
  const [isAddressExpanded, setIsAddressExpanded] = useState(false);
  const [isPreviousSchoolExpanded, setIsPreviousSchoolExpanded] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoChecking, setPhotoChecking] = useState(false);
  const [usesCustomGuardianRelationship, setUsesCustomGuardianRelationship] = useState(false);
  const cardDetailsRef = useRef<StudentCardDetailsHandle>(null);
  // The student shown now: the review page moves between students without remounting.
  const shownStudent = useRef(studentId);
  useEffect(() => {
    shownStudent.current = studentId;
  }, [studentId]);

  const { user } = useAuth();
  const isTeacher = user?.role === USER_ROLES.TEACHER;

  const { data: classesData, isLoading: isClassesLoading } = useClasses({
    page_size: 100,
    ...(isTeacher && mode === 'create' ? { for_student_form: true } : {}),
  });
  const classes = useMemo<Class[]>(() => classesData?.data || [], [classesData]);
  const isTeacherWithoutManagedClasses =
    isTeacher && mode === 'create' && !isClassesLoading && classes.length === 0;

  const { supervisors, isLoading: isSupervisorsLoading } = useSupervisors();
  const duplicateHandler = useDeletedDuplicateHandler<{
    payload: { classId: string; payload: CreateStudentPayload };
    deletedRecordId?: string | null;
  }>();

  const form = useForm<StudentFormData>({
    resolver: zodResolver(studentFormSchema),
    ...STANDARD_FORM_VALIDATION_CONFIG,
    defaultValues: STUDENT_FORM_DEFAULT_VALUES,
  });

  const supervisorEmailValue = form.watch('supervisor_email');

  const supervisorOptions = useMemo(() => {
    const options = supervisors.map((teacher) => ({
      value: teacher.email,
      label: `${teacher.full_name} (${teacher.email})`,
    }));

    if (supervisorEmailValue && !options.some((option) => option.value === supervisorEmailValue)) {
      options.unshift({
        value: supervisorEmailValue,
        label: supervisorEmailValue,
      });
    }

    return options;
  }, [supervisors, supervisorEmailValue]);

  const classId = form.watch('class_id');
  useEffect(() => {
    if (classId && classes.length > 0) {
      const selectedClass = classes.find((c) => c.public_id === classId);
      const classTeacher = selectedClass?.class_teacher;

      const derivedClassTeacherEmail =
        classTeacher?.email ||
        (classTeacher?.public_id
          ? supervisors.find((teacher) => teacher.public_id === classTeacher.public_id)?.email
          : undefined);

      if (derivedClassTeacherEmail) {
        form.setValue('supervisor_email', derivedClassTeacherEmail, {
          shouldValidate: true,
        });
      } else {
        form.setValue('supervisor_email', '');
      }
    } else if (!classId) {
      form.setValue('supervisor_email', '');
    }
  }, [classId, classes, supervisors, form]);

  useEffect(() => {
    if (initialData && (mode === 'edit' || mode === 'view')) {
      const normalizedRelationship = (initialData.guardian_relationship || '').trim().toLowerCase();
      const isPresetRelationship = RELATIONSHIP_OPTIONS.some(
        (option) => option.value !== RELATIONSHIP.OTHER && option.value === normalizedRelationship
      );

      setUsesCustomGuardianRelationship(
        Boolean(initialData.guardian_relationship) && !isPresetRelationship
      );
      form.reset(getStudentFormValuesFromInitialData(initialData), { keepDefaultValues: false });
    }
  }, [initialData, mode, form]);

  const createMutation = useCreateStudent({
    onSuccess: async (createdStudent) => {
      // Upload photo before navigating away (runs even after unmount)
      if (photoFile && createdStudent?.user_info?.public_id) {
        try {
          await uploadProfilePhotoForUser(createdStudent.user_info.public_id, photoFile);
        } catch (error) {
          toast.error(
            `Student created, but the photo was not saved: ${getErrorMessage(error, 'upload failed')} You can upload it later.`
          );
        }
      }
      toast.success(SuccessMessages.STUDENT.CREATE_SUCCESS);
      duplicateHandler.closeDialog();
      onSuccess();
    },
    onError: (error) => {
      if (isDeletedDuplicateError(error)) {
        const message = getDeletedDuplicateMessage(error);
        const deletedRecordId = getDeletedRecordId(error);

        const formData = form.getValues();
        const payload = transformStudentFormToPayload(formData);
        duplicateHandler.openDialog(message, {
          payload: { classId: formData.class_id, payload },
          deletedRecordId,
        });
        return;
      }

      const result = applyFieldErrors(error, form.setError, STUDENT_FORM_FIELD_ERROR_MAP);
      if (result.hasFieldErrors) {
        scrollToFirstFormError(
          setIsAddressExpanded,
          setIsPreviousSchoolExpanded,
          form.formState.errors
        );
      }
      if (!wasErrorToasted(error)) {
        toast.error(ErrorMessages.STUDENT.CREATE_FAILED, {
          description: result.toastMessage,
        });
      }
    },
  });

  const updateMutation = useUpdateStudent({
    // A save that finishes after moving to another student saves only that first student:
    // it never saves or closes the student shown now (checked again after the card save).
    onSuccess: async (_data, variables) => {
      if (variables.publicId !== shownStudent.current) {
        toast.success(SuccessMessages.STUDENT.UPDATE_SUCCESS);
        return;
      }
      const cardSaved = (await cardDetailsRef.current?.save()) ?? true;
      if (variables.publicId !== shownStudent.current) {
        toast.success(SuccessMessages.STUDENT.UPDATE_SUCCESS);
        return;
      }
      if (!cardSaved) {
        toast.error('Student saved, but some ID card details need fixing.');
        return;
      }
      toast.success(SuccessMessages.STUDENT.UPDATE_SUCCESS);
      onSuccess();
    },
    onError: (error) => {
      const result = applyFieldErrors(error, form.setError, STUDENT_FORM_FIELD_ERROR_MAP);
      if (result.hasFieldErrors) {
        scrollToFirstFormError(
          setIsAddressExpanded,
          setIsPreviousSchoolExpanded,
          form.formState.errors
        );
      }
      if (!wasErrorToasted(error)) {
        toast.error(ErrorMessages.STUDENT.UPDATE_FAILED, {
          description: result.toastMessage,
        });
      }
    },
  });

  const reactivateMutation = useReactivateStudent({
    onSuccess: () => {
      duplicateHandler.closeDialog();
      onSuccess();
    },
    onError: (error) => {
      if (!wasErrorToasted(error)) {
        toast.error(ToastTitles.ERROR, {
          description: getErrorMessage(error, ErrorMessages.STUDENT.REACTIVATE_FAILED),
        });
      }
    },
  });

  const handleReactivate = () => {
    const deletedRecordId = duplicateHandler.pendingData?.deletedRecordId;
    const classId = duplicateHandler.pendingData?.payload.classId;

    if (!deletedRecordId || !classId) {
      toast.error(ErrorMessages.STUDENT.NOT_FOUND);
      return;
    }

    reactivateMutation.mutate({ classId, publicId: deletedRecordId });
  };

  const handleForceCreate = () => {
    if (duplicateHandler.pendingData) {
      const { classId, payload } = duplicateHandler.pendingData.payload;
      createMutation.mutate({ classId, payload, forceCreate: true });
      duplicateHandler.closeDialog();
    }
  };

  const onSubmit = (data: StudentFormData) => {
    if (photoChecking) {
      toast.info('Please wait until the photo has been checked.');
      return;
    }
    const payload = transformStudentFormToPayload(data);

    if (mode === 'create') {
      createMutation.mutate({ classId: data.class_id, payload });
    } else if (mode === 'edit' && studentId && initialData) {
      updateMutation.mutate({
        classId: data.class_id,
        publicId: studentId,
        payload,
      });
    }
  };

  const onInvalid = () => {
    scrollToFirstFormError(
      setIsAddressExpanded,
      setIsPreviousSchoolExpanded,
      form.formState.errors
    );
  };

  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isLoading = isLoadingData || createMutation.isPending || updateMutation.isPending;

  const selectedClassId = form.watch('class_id');
  const isClassSelected = mode !== 'create' || !!selectedClassId;

  if (isTeacherWithoutManagedClasses) {
    return (
      <Alert className="border-amber-200 bg-amber-50">
        <Info className="h-4 w-4 text-amber-700" />
        <AlertDescription className="text-amber-900">
          You are not eligible to add any student because you are not assigned as class teacher for
          any class.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
          {/* Quick Add Toggle - Only for create mode */}
          {mode === 'create' && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <Label htmlFor="quick-add" className="text-sm font-medium">
                    Quick Add (Only Required Fields)
                  </Label>
                  <Switch
                    id="quick-add"
                    checked={useQuickAdd}
                    onCheckedChange={setUseQuickAdd}
                    disabled={isViewMode}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Teacher Information Alert */}
          {isTeacher && mode === 'create' && (
            <Alert className="border-blue-200 bg-blue-50">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                You can add students only for classes where you are assigned as the class teacher.
              </AlertDescription>
            </Alert>
          )}

          {/* Class Selection - Required First Step */}
          <Card className="border-primary/50 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold">
                  1
                </span>{' '}
                Select Class
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ClassSelectField
                control={form.control}
                name="class_id"
                label="Class *"
                placeholder={FormPlaceholders.SELECT_CLASS}
                classes={classes.map((cls) => ({
                  public_id: cls.public_id,
                  name: cls.name,
                  master_class: cls.class_master?.name,
                }))}
                disabled={isViewMode || mode === 'edit'}
              />
              <FormField
                control={form.control}
                name="supervisor_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supervisor (Class Teacher)</FormLabel>
                    <FormControl>
                      <SearchableSelect
                        key={`supervisor-${field.value}`}
                        options={supervisorOptions}
                        value={field.value || ''}
                        onValueChange={(value: string) => {
                          field.onChange(value);
                          field.onBlur();
                          void form.trigger('supervisor_email');
                        }}
                        placeholder={
                          isSupervisorsLoading ? CommonUiText.LOADING : 'Select supervisor'
                        }
                        searchPlaceholder="Search supervisors..."
                        disabled={isViewMode || isSupervisorsLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Show message if class not selected in create mode */}
          {!isClassSelected && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-6">
                <p className="text-sm text-amber-800">
                  Please select a class to continue filling the student information.
                </p>
              </CardContent>
            </Card>
          )}

          {mode === 'create' && useQuickAdd ? (
            <MinimalStudentFields control={form.control} disabled={!isClassSelected} />
          ) : (
            <>
              {beforeBasicInfo}
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-medium">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Profile Photo */}
                  <FormProfilePhoto
                    mode={mode}
                    userPublicId={initialData?.user_info?.public_id}
                    name={
                      initialData
                        ? `${initialData.user_info?.first_name || ''} ${initialData.user_info?.last_name || ''}`.trim()
                        : undefined
                    }
                    gender={initialData?.user_info?.gender || undefined}
                    onFileSelected={setPhotoFile}
                    onCheckingChange={setPhotoChecking}
                    disabled={isLoading || !isClassSelected}
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <TextInputField
                      control={form.control}
                      name="first_name"
                      label="First Name"
                      placeholder={FormPlaceholders.ENTER_FIRST_NAME}
                      disabled={isViewMode || !isClassSelected}
                      required
                      validationType="name"
                      validationOptions={{ fieldName: 'First name' }}
                    />
                    <TextInputField
                      control={form.control}
                      name="last_name"
                      label="Last Name"
                      placeholder={FormPlaceholders.ENTER_LAST_NAME}
                      disabled={isViewMode || !isClassSelected}
                      required
                      validationType="name"
                      validationOptions={{ fieldName: 'Last name' }}
                    />
                    <TextInputField
                      control={form.control}
                      name="roll_number"
                      label="Roll Number"
                      placeholder={FormPlaceholders.ENTER_ROLL_NUMBER}
                      disabled={isViewMode || !isClassSelected}
                      required
                      validationType="alphanumeric"
                    />
                    <TextInputField
                      control={form.control}
                      name="email"
                      label="Email"
                      type="email"
                      placeholder={FormPlaceholders.ENTER_EMAIL}
                      disabled={isViewMode || !isClassSelected}
                      validationType="email"
                    />
                    <TextInputField
                      control={form.control}
                      name="phone"
                      label="Phone"
                      placeholder={FormPlaceholders.ENTER_PHONE_NUMBER}
                      disabled={isViewMode || !isClassSelected}
                      validationType="phone"
                    />
                    {isViewMode && !!initialData?.user_info?.username && (
                      <div className="space-y-2">
                        <Label htmlFor="student-username">Username</Label>
                        <Input
                          id="student-username"
                          value={initialData.user_info.username}
                          readOnly
                          disabled
                        />
                      </div>
                    )}
                    <GenderField
                      control={form.control}
                      name="gender"
                      disabled={isViewMode || !isClassSelected}
                      required
                    />
                    <BloodGroupField
                      control={form.control}
                      name="blood_group"
                      disabled={isViewMode || !isClassSelected}
                    />
                    <DateInputField
                      control={form.control}
                      name="date_of_birth"
                      label="Date of Birth"
                      disabled={isViewMode || !isClassSelected}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Admission Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-medium">Admission Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <TextInputField
                    control={form.control}
                    name="admission_number"
                    label="Admission Number"
                    placeholder={FormPlaceholders.ENTER_ADMISSION_NUMBER}
                    disabled={isViewMode || !isClassSelected}
                    validationType="alphanumeric"
                  />
                  <DateInputField
                    control={form.control}
                    name="admission_date"
                    label="Admission Date"
                    disabled={isViewMode || !isClassSelected}
                  />
                </CardContent>
              </Card>

              {/* Guardian Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-medium">Guardian Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <TextInputField
                    control={form.control}
                    name="guardian_name"
                    label="Guardian Name"
                    placeholder={FormPlaceholders.ENTER_GUARDIAN_NAME}
                    disabled={isViewMode || !isClassSelected}
                    validationType="name"
                    validationOptions={{ fieldName: 'Guardian name' }}
                  />
                  <FormField
                    control={form.control}
                    name="guardian_relationship"
                    render={({ field }) =>
                      (() => {
                        const relationshipValue =
                          typeof field.value === 'string' ? field.value : '';
                        const normalizedRelationshipValue = relationshipValue.trim().toLowerCase();
                        const usesPresetRelationship = RELATIONSHIP_OPTIONS.some(
                          (option) =>
                            option.value !== RELATIONSHIP.OTHER &&
                            option.value === normalizedRelationshipValue
                        );
                        let selectedRelationship = '';
                        if (usesCustomGuardianRelationship) {
                          selectedRelationship = RELATIONSHIP.OTHER;
                        } else if (usesPresetRelationship) {
                          selectedRelationship = normalizedRelationshipValue;
                        } else if (relationshipValue) {
                          selectedRelationship = RELATIONSHIP.OTHER;
                        }

                        return (
                          <FormItem>
                            <FormLabel>Relationship</FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                <SearchableSelect
                                  key={`${initialData?.public_id || 'new'}-${selectedRelationship}`}
                                  options={RELATIONSHIP_OPTIONS.map((option) => ({
                                    value: option.value,
                                    label: option.label,
                                  }))}
                                  value={selectedRelationship}
                                  onValueChange={(value: string) => {
                                    const isOtherSelected = value === RELATIONSHIP.OTHER;

                                    setUsesCustomGuardianRelationship(isOtherSelected);
                                    field.onChange(isOtherSelected ? '' : value);
                                    field.onBlur();
                                    void form.trigger('guardian_relationship');
                                  }}
                                  placeholder="Select relationship"
                                  disabled={isViewMode || !isClassSelected}
                                />
                                {selectedRelationship === RELATIONSHIP.OTHER && (
                                  <Input
                                    value={relationshipValue}
                                    onChange={(event) => field.onChange(event.target.value)}
                                    onBlur={field.onBlur}
                                    placeholder="e.g. Uncle, Aunt, Brother"
                                    disabled={isViewMode || !isClassSelected}
                                  />
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      })()
                    }
                  />
                </CardContent>
              </Card>

              {/* Medical & Additional Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-medium">
                    Medical & Additional Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="medical_conditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Medical Conditions</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder={FormPlaceholders.MEDICAL_CONDITIONS}
                            disabled={isViewMode || !isClassSelected}
                            className="min-h-[80px]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder={FormPlaceholders.ENTER_ADDITIONAL_NOTES}
                            disabled={isViewMode || !isClassSelected}
                            className="min-h-[80px]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Previous School Information */}
              <Card>
                <CardHeader
                  className="cursor-pointer"
                  onClick={() => setIsPreviousSchoolExpanded(!isPreviousSchoolExpanded)}
                >
                  <CardTitle className="flex items-center justify-between text-base font-medium">
                    <span>
                      Previous School Information{' '}
                      <span className="text-muted-foreground text-sm font-normal">(Optional)</span>
                    </span>
                    {isPreviousSchoolExpanded ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </CardTitle>
                </CardHeader>
                {isPreviousSchoolExpanded && (
                  <CardContent className="space-y-4">
                    <TextInputField
                      control={form.control}
                      name="previous_school_name"
                      label="Previous School Name"
                      placeholder={FormPlaceholders.ENTER_PREVIOUS_SCHOOL_NAME}
                      disabled={isViewMode || !isClassSelected}
                      validationType="text"
                      validationOptions={{ fieldName: 'Previous school name', maxLength: 255 }}
                    />
                    <TextInputField
                      control={form.control}
                      name="previous_school_class"
                      label="Previous School Class"
                      placeholder={FormPlaceholders.ENTER_PREVIOUS_CLASS}
                      disabled={isViewMode || !isClassSelected}
                      validationType="text"
                      validationOptions={{ fieldName: 'Previous school class', maxLength: 50 }}
                    />
                    <FormField
                      control={form.control}
                      name="previous_school_address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Previous School Address</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder={FormPlaceholders.ENTER_PREVIOUS_SCHOOL_ADDRESS}
                              disabled={isViewMode}
                              className="min-h-[80px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                )}
              </Card>

              {/* Address */}
              <Card>
                <CardHeader
                  className="cursor-pointer"
                  onClick={() => setIsAddressExpanded(!isAddressExpanded)}
                >
                  <CardTitle className="flex items-center justify-between text-base font-medium">
                    <span>
                      Address{' '}
                      <span className="text-muted-foreground text-sm font-normal">(Optional)</span>
                    </span>
                    {isAddressExpanded ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </CardTitle>
                </CardHeader>
                {isAddressExpanded && (
                  <CardContent>
                    <AddressForm
                      form={form}
                      disabled={isViewMode || !isClassSelected}
                      fieldNames={{
                        addressType: 'addressType',
                        streetAddress: 'streetAddress',
                        addressLine2: 'addressLine2',
                        city: 'city',
                        state: 'state',
                        zipCode: 'zipCode',
                        country: 'country',
                      }}
                    />
                  </CardContent>
                )}
              </Card>

              {(isEditMode || isViewMode) && initialData && (
                <StudentCardDetails
                  // One instance per student: unsaved values never carry over to another.
                  key={studentId}
                  ref={cardDetailsRef}
                  classId={initialData.class_info?.public_id}
                  studentId={studentId}
                  readOnly={isViewMode}
                />
              )}

              {/* Metadata */}
              {(isEditMode || isViewMode) && initialData && (
                <FormMetadata
                  createdAt={initialData.created_at}
                  updatedAt={initialData.updated_at}
                />
              )}
            </>
          )}

          {/* Form Actions */}
          <FormActions
            mode={mode}
            onCancel={onCancel}
            isSubmitting={isLoading || photoChecking}
            submitLabel={mode === 'create' ? 'Create Student' : 'Update Student'}
          />
        </form>
      </Form>

      {/* Deleted Duplicate Dialog */}
      <DeletedDuplicateDialog
        open={duplicateHandler.isOpen}
        onOpenChange={duplicateHandler.closeDialog}
        message={duplicateHandler.message}
        onReactivate={handleReactivate}
        onCreateNew={handleForceCreate}
      />
    </>
  );
}
