/**
 * Add or edit an EduCard admin, agent or engineer (EduCard admins only): details,
 * role, reporting line and territories. Validation and the API mapping are the web
 * console's (from @educard/shared). Profile pictures are managed on the web console.
 */

import {
  EDUCARD_ROLE_OPTIONS,
  EMPTY_STAFF,
  GENDER_OPTIONS,
  designationForRole,
  designationOptions,
  formToPayload,
  getFieldErrors,
  staffFormErrors,
  staffStatus,
  staffToForm,
  supervisorOptions,
  territoryOptions,
  type EducardStaff,
  type StaffFormValues,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { ConfirmDialog } from '@/components/common';
import { FormDatePicker, FormInput } from '@/components/forms';
import { SearchableMultiSelect, SearchableSelect } from '@/components/ui';
import {
  InfoRow,
  PlatformDetailScreen,
  Section,
  StatusBadge,
  useActiveStaff,
  useDesignations,
  useResendStaffInvite,
  useSaveStaff,
  useSetStaffActive,
  useStaffMember,
  useTerritories,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

type FieldErrors = Partial<Record<keyof StaffFormValues, string>>;

const NONE_OPTION = { value: '', label: 'None' };

/** Sign-in state, resend invite and switching the account on or off. */
function AccountSection({ staff }: Readonly<{ staff: EducardStaff }>) {
  const resend = useResendStaffInvite();
  const setActive = useSetStaffActive();
  const [confirming, setConfirming] = useState(false);
  const active = staff.is_active;

  return (
    <Section title="Sign-in">
      <StatusBadge status={staffStatus(staff, 'Waiting to set password')} />
      <InfoRow label="Username" value={staff.username} />
      <InfoRow
        label="Password"
        value={staff.invite_pending ? 'Not set yet' : 'Set'}
      />
      <InfoRow label="Schools" value={staff.assigned_organization_count} />
      {staff.invite_pending && active ? (
        <Text style={platformStyles.meta}>
          The set-password link is valid for 72 hours. Resend it if it expired.
        </Text>
      ) : null}
      <View style={platformStyles.actions}>
        {staff.invite_pending && active ? (
          <TouchableOpacity
            style={platformStyles.outlineButton}
            disabled={resend.isPending}
            onPress={() => resend.mutate(staff.public_id)}
          >
            <Text style={platformStyles.outlineButtonText}>Resend invite</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={active ? platformStyles.dangerButton : platformStyles.button}
          disabled={setActive.isPending}
          onPress={() => setConfirming(true)}
        >
          <Text
            style={
              active
                ? platformStyles.dangerButtonText
                : platformStyles.buttonText
            }
          >
            {active ? 'Deactivate' : 'Activate'}
          </Text>
        </TouchableOpacity>
      </View>
      <ConfirmDialog
        visible={confirming}
        title={
          active
            ? `Deactivate ${staff.full_name}?`
            : `Activate ${staff.full_name}?`
        }
        message={
          active
            ? 'They can no longer sign in until you activate them again.'
            : 'They can sign in again.'
        }
        confirmText={active ? 'Deactivate' : 'Activate'}
        confirmVariant={active ? 'danger' : 'success'}
        isLoading={setActive.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          setActive.mutate(
            { id: staff.public_id, active: !active },
            { onSuccess: () => setConfirming(false) },
          )
        }
      />
    </Section>
  );
}

function StaffForm({ staff }: Readonly<{ staff?: EducardStaff }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const isNew = !staff;
  const [values, setValues] = useState<StaffFormValues>(
    staff ? staffToForm(staff) : EMPTY_STAFF,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const save = useSaveStaff();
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

  const submit = () => {
    const found = staffFormErrors(values);
    if (found) {
      setErrors(found);
      return;
    }
    save.mutate(
      { id: staff?.public_id, payload: formToPayload(values) },
      {
        // A new member is back on the team list, where they now appear.
        onSuccess: () => {
          if (isNew) {
            navigation.goBack();
          }
        },
        // Put backend field errors (e.g. email already used) under the field.
        onError: error => setErrors(getFieldErrors(error) as FieldErrors),
      },
    );
  };

  return (
    <>
      {staff ? <AccountSection staff={staff} /> : null}
      {isNew ? (
        <Text style={platformStyles.note}>
          After you save, we email a username and a set-password link (valid for
          72 hours) to the address below.
        </Text>
      ) : null}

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
          save.isPending && platformStyles.disabled,
        ]}
        disabled={save.isPending}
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
      title={id ? (staff?.full_name ?? 'Staff member') : 'Add staff member'}
      subtitle={
        staff
          ? `${staff.role_label} · ${staff.profile?.employee_code ?? '—'}`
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
