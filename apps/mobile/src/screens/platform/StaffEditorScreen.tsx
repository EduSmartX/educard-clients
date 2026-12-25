/**
 * Add or edit an EduCard admin, agent or engineer (EduCard admins only): picture,
 * details, role, reporting line and territories. Sign-in state, deactivate and delete
 * live on the person's page. Validation and the API mapping are the web console's
 * (from @educard/shared).
 */

import {
  EDUCARD_ROLE_OPTIONS,
  EMPTY_STAFF,
  GENDER_OPTIONS,
  STAFF_PHOTO_MAX_MB,
  designationForRole,
  designationOptions,
  formToPayload,
  getFieldErrors,
  staffFormErrors,
  staffToForm,
  supervisorOptions,
  territoryOptions,
  type EducardStaff,
  type StaffFormValues,
  type UploadFile,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import type { Asset } from 'react-native-image-picker';

import type { FramedPhoto } from '@/components/common/FramedPhoto';
import { FormDatePicker, FormInput, FormPhotoUpload } from '@/components/forms';
import { getMediaUrl } from '@/constants/config';
import { SearchableMultiSelect, SearchableSelect } from '@/components/ui';
import {
  PlatformDetailScreen,
  Section,
  useActiveStaff,
  useDesignations,
  useSaveStaff,
  useSaveStaffPhoto,
  useStaffMember,
  useTerritories,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

type FieldErrors = Partial<Record<keyof StaffFormValues, string>>;

/** A picked picture, uploaded as React Native's `{ uri, name, type }` file. */
type PickedPhoto = Exclude<UploadFile, Blob>;

const NONE_OPTION = { value: '', label: 'None' };

/**
 * Add or edit an EduCard staff member. photo is undefined when unchanged, a file to
 * upload, or null to remove the saved picture; photoFrame is its ID card crop (the server
 * cuts the photo to it).
 */
function StaffForm({ staff }: Readonly<{ staff?: EducardStaff }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const isNew = !staff;
  const [values, setValues] = useState<StaffFormValues>(
    staff ? staffToForm(staff) : EMPTY_STAFF,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const save = useSaveStaff();
  const savePhoto = useSaveStaffPhoto();
  const [photo, setPhoto] = useState<PickedPhoto | null | undefined>();
  const [photoFrame, setPhotoFrame] = useState<FramedPhoto | null>(null);
  const [photoPreparing, setPhotoPreparing] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const saving = save.isPending || savePhoto.isPending;
  const savedPhoto = getMediaUrl(staff?.photo_url) ?? null;
  const shownPhoto = photo === null ? null : (photo?.uri ?? savedPhoto);
  const { data: designations } = useDesignations();
  const { data: managers } = useActiveStaff();
  const { data: territories = [], isLoading: loadingTerritories } =
    useTerritories();

  const set = <K extends keyof StaffFormValues>(
    key: K,
    value: StaffFormValues[K],
  ) => {
    setValues(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
  };

  // Choosing Engineer / Agent fills in that designation, unless one is already picked.
  const setRole = (role: string) =>
    setValues(current => ({
      ...current,
      role: role as StaffFormValues['role'],
      designation:
        current.designation ||
        designationForRole(role, designations?.data ?? []) ||
        '',
    }));

  /** Removing a picture not saved yet just drops it. */
  const pickPhoto = (
    uri: string | null,
    asset: Asset | null,
    framed: FramedPhoto | null,
  ) => {
    setPhotoError('');
    if (!uri || !asset) {
      setPhoto(staff?.photo_url ? null : undefined);
      setPhotoFrame(null);
      return;
    }
    if ((asset.fileSize ?? 0) > STAFF_PHOTO_MAX_MB * 1024 * 1024) {
      setPhotoError(`That picture is larger than ${STAFF_PHOTO_MAX_MB} MB.`);
      return;
    }
    setPhotoFrame(framed);
    setPhoto({
      uri,
      name: asset.fileName ?? uri.split('/').pop() ?? 'photo.jpg',
      type: asset.type ?? 'image/jpeg',
    });
  };

  /**
   * Backend field errors (e.g. email already used) go under their field. If the member is
   * saved but the picture fails, a new member's page opens so it can be tried again.
   */
  const submit = () => {
    const found = staffFormErrors(values);
    if (found) {
      setErrors(found);
      return;
    }
    save.mutate(
      { id: staff?.public_id, payload: formToPayload(values) },
      {
        onSuccess: response => {
          const savedId = response.data.public_id;
          // Back to where the form was opened: the team list (new) or their page.
          const done = () => {
            setPhoto(undefined);
            navigation.goBack();
          };
          if (photo === undefined) {
            done();
            return;
          }
          savePhoto.mutate(
            {
              id: savedId,
              photo,
              crop: photo ? (photoFrame?.crop ?? undefined) : undefined,
            },
            {
              onSuccess: done,
              onError: error => {
                setPhotoError(getFieldErrors(error).photo ?? '');
                if (isNew) {
                  navigation.replace('PlatformStaffEditor', { id: savedId });
                }
              },
            },
          );
        },
        onError: error => setErrors(getFieldErrors(error) as FieldErrors),
      },
    );
  };

  return (
    <>
      {isNew ? (
        <Text style={platformStyles.note}>
          After you save, we email a username and a set-password link (valid for
          72 hours) to the address below.
        </Text>
      ) : null}

      <Section
        title="Profile picture"
        hint={`JPG, PNG or WebP up to ${STAFF_PHOTO_MAX_MB} MB. Saved when you save the form.`}
      >
        <FormPhotoUpload
          label=""
          imageUri={shownPhoto}
          framed={photoFrame}
          onImageSelected={pickPhoto}
          onPreparingChange={setPhotoPreparing}
          name={`${values.first_name} ${values.last_name}`.trim()}
          disabled={saving}
        />
        {photoError ? (
          <Text style={platformStyles.dangerButtonText}>{photoError}</Text>
        ) : null}
      </Section>

      <Section title="Personal details">
        <FormInput
          label="First name"
          required
          value={values.first_name}
          onChangeText={value => set('first_name', value)}
          error={errors.first_name}
        />
        <FormInput
          label="Last name"
          required
          value={values.last_name}
          onChangeText={value => set('last_name', value)}
          error={errors.last_name}
        />
        <FormInput
          label="Email (login)"
          required
          keyboardType="email-address"
          autoCapitalize="none"
          value={values.email}
          onChangeText={value => set('email', value)}
          error={errors.email}
          hint={isNew ? 'The welcome email goes here.' : undefined}
        />
        <FormInput
          label="Phone"
          keyboardType="number-pad"
          maxLength={10}
          value={values.phone}
          onChangeText={value => set('phone', value)}
          error={errors.phone}
        />
        <SearchableSelect
          label="Gender"
          options={[NONE_OPTION, ...GENDER_OPTIONS]}
          value={values.gender}
          onValueChange={value => set('gender', value)}
        />
        <FormDatePicker
          label="Joining date"
          value={values.joining_date}
          onChange={value => set('joining_date', value)}
        />
      </Section>

      <Section title="Role & employment">
        <FormInput
          label="Employee code"
          autoCapitalize="characters"
          maxLength={20}
          placeholder={isNew ? 'Auto' : ''}
          value={values.employee_code}
          onChangeText={value => set('employee_code', value)}
          error={errors.employee_code}
          hint={
            isNew ? 'Leave blank to use the next code (EC00001…).' : undefined
          }
        />
        <SearchableSelect
          label="Role"
          options={[...EDUCARD_ROLE_OPTIONS]}
          value={values.role}
          onValueChange={setRole}
        />
        <SearchableSelect
          label="Designation"
          options={[
            NONE_OPTION,
            ...designationOptions(designations?.data ?? []),
          ]}
          value={values.designation}
          onValueChange={value => set('designation', value)}
        />
        <SearchableSelect
          label="Supervisor"
          options={[
            NONE_OPTION,
            ...supervisorOptions(managers?.data ?? [], staff?.public_id),
          ]}
          value={values.supervisor}
          onValueChange={value => set('supervisor', value)}
        />
      </Section>

      <Section
        title="Territories"
        hint="The supervisor also sees this person's schools."
      >
        <SearchableMultiSelect
          options={territoryOptions(territories)}
          value={values.territories}
          onChange={value => set('territories', value)}
          placeholder="Choose territories"
          loading={loadingTerritories}
        />
        {errors.territories ? (
          <Text style={platformStyles.dangerButtonText}>
            {errors.territories}
          </Text>
        ) : null}
      </Section>

      <Section title="Notes">
        <FormInput
          label="Notes"
          multiline
          value={values.notes}
          onChangeText={value => set('notes', value)}
        />
      </Section>

      <TouchableOpacity
        style={[
          platformStyles.button,
          (saving || photoPreparing) && platformStyles.disabled,
        ]}
        disabled={saving || photoPreparing}
        onPress={submit}
      >
        <Text style={platformStyles.buttonText}>
          {isNew ? 'Add & send invite' : 'Save changes'}
        </Text>
      </TouchableOpacity>
    </>
  );
}

export default function StaffEditorScreen() {
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformStaffEditor'>>();
  const id = params?.id;
  const { data: staff, isLoading, isRefetching, refetch } = useStaffMember(id);

  return (
    <PlatformDetailScreen
      title={id ? 'Edit profile' : 'Add staff member'}
      subtitle={
        staff
          ? [staff.full_name, staff.profile?.employee_code]
              .filter(Boolean)
              .join(' · ')
          : 'They get an email to set their own password'
      }
      isLoading={!!id && isLoading}
      notFound={!!id && !staff}
      notFoundMessage="Staff member not found"
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {/* The form starts from the loaded values. */}
      {!id || staff ? (
        <StaffForm key={staff?.public_id ?? 'new'} staff={staff} />
      ) : null}
    </PlatformDetailScreen>
  );
}
