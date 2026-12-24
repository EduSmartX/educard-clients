/**
 * The three signup steps: emails and their codes, organization details, and the
 * administrator. Each reads and updates the shared form from useSignupForm.
 */
import {
  Colors,
  ORGANIZATION_TYPES,
  BOARD_AFFILIATIONS,
  GENDER_OPTIONS,
} from '@educard/shared';
import {
  Mail,
  Building2,
  ArrowLeft,
  ArrowRight,
  Shield,
  User,
  Phone,
  CheckCircle2,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { AddressForm } from '@/components/forms';

import {
  DropdownField,
  EmailOtpCard,
  IconField,
  OptionModal,
} from './signup-fields';
import { styles } from './signup-styles';
import type { SignupForm } from './use-signup-form';

type StepProps = Readonly<{ form: SignupForm }>;

function BackButton({ onPress }: Readonly<{ onPress: () => void }>) {
  return (
    <TouchableOpacity style={styles.secondaryButton} onPress={onPress}>
      <ArrowLeft size={20} color={Colors.gray[600]} />
      <Text style={styles.secondaryButtonText}>Back</Text>
    </TouchableOpacity>
  );
}

/** Step 1: email entry and OTP verification. */
export function EmailStep({ form }: StepProps) {
  const {
    useSameEmail,
    adminOtpVerified,
    orgOtpVerified,
    otpsSent,
    isLoading,
    focusedInput,
    setFocusedInput,
  } = form;
  const allVerified = useSameEmail
    ? adminOtpVerified
    : adminOtpVerified && orgOtpVerified;
  const focus = { focusedInput, setFocusedInput };

  return (
    <Animated.View entering={FadeInUp.duration(400)} style={styles.stepContent}>
      <IconField
        {...focus}
        label="Administrator Email *"
        icon={Mail}
        iconSize={20}
        focusKey="adminEmail"
        placeholder="admin@yourschool.edu"
        value={form.adminEmail}
        onChangeText={form.setAdminEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        editable={!otpsSent}
      />

      <TouchableOpacity
        style={styles.toggleContainer}
        disabled={otpsSent}
        onPress={() => {
          form.setUseSameEmail(!useSameEmail);
          if (!useSameEmail) form.setOrgEmail(form.adminEmail);
        }}
      >
        <View style={[styles.checkbox, useSameEmail && styles.checkboxChecked]}>
          {useSameEmail && <CheckCircle2 size={16} color="#fff" />}
        </View>
        <Text style={styles.toggleText}>Use same email for organization</Text>
      </TouchableOpacity>

      {!useSameEmail && (
        <IconField
          {...focus}
          label="Organization Email *"
          icon={Building2}
          iconSize={20}
          focusKey="orgEmail"
          placeholder="contact@yourschool.edu"
          value={form.orgEmail}
          onChangeText={form.setOrgEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!otpsSent}
        />
      )}

      {!otpsSent && (
        <TouchableOpacity
          style={[
            styles.primaryButton,
            styles.stackedButton,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={() => {
            form.handleSendOtps();
          }}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.primaryButtonText}>
                Send Verification Code
              </Text>
              <ArrowRight size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      )}

      {otpsSent && (
        <>
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIcon,
                { backgroundColor: Colors.success[50] },
              ]}
            >
              <Shield size={24} color={Colors.success[600]} />
            </View>
            <View>
              <Text style={styles.sectionTitle}>Verify OTP</Text>
            </View>
          </View>

          <EmailOtpCard
            label={useSameEmail ? 'Verification Code' : 'Admin Email Code'}
            value={form.adminOtp}
            onChangeText={form.setAdminOtp}
            verified={adminOtpVerified}
            isLoading={isLoading}
            onVerify={() => {
              void form.handleVerifyAdminOtp();
            }}
            hint={form.adminEmail}
          />

          {!useSameEmail && (
            <EmailOtpCard
              label="Organization Email Code"
              value={form.orgOtp}
              onChangeText={form.setOrgOtp}
              verified={orgOtpVerified}
              isLoading={isLoading}
              onVerify={() => {
                void form.handleVerifyOrgOtp();
              }}
              hint={form.orgEmail}
            />
          )}

          <TouchableOpacity
            style={[
              styles.primaryButton,
              styles.stackedButton,
              !allVerified && styles.buttonDisabled,
            ]}
            onPress={form.handleVerificationContinue}
            disabled={!allVerified}
          >
            <Text style={styles.primaryButtonText}>Continue</Text>
            <ArrowRight size={20} color="#fff" />
          </TouchableOpacity>
        </>
      )}

      <View style={styles.loginPrompt}>
        <Text style={styles.loginPromptText}>
          Do you have an account already?{' '}
        </Text>
        <TouchableOpacity onPress={() => form.navigation.navigate('Login')}>
          <Text style={styles.loginPromptLink}>Login</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

/** Step 2: organization details. */
export function OrgDetailsStep({ form }: StepProps) {
  const [showOrgTypeDropdown, setShowOrgTypeDropdown] = useState(false);
  const [showBoardDropdown, setShowBoardDropdown] = useState(false);
  const { errors, clearError, focusedInput, setFocusedInput } = form;
  const focus = { focusedInput, setFocusedInput };

  return (
    <Animated.View entering={FadeInUp.duration(400)} style={styles.stepContent}>
      <IconField
        {...focus}
        label="Organization Name *"
        icon={Building2}
        iconSize={20}
        focusKey="orgName"
        error={errors.orgName}
        placeholder="ABC International School"
        value={form.orgName}
        onChangeText={v => {
          form.setOrgName(v);
          clearError('orgName');
        }}
      />

      <DropdownField
        label="Organization Type *"
        options={ORGANIZATION_TYPES}
        value={form.orgType}
        placeholder="Select organization type"
        error={errors.orgType}
        onPress={() => setShowOrgTypeDropdown(true)}
      />

      <DropdownField
        label="Board Affiliation"
        options={BOARD_AFFILIATIONS}
        value={form.boardAffiliation}
        placeholder="Select board affiliation"
        onPress={() => setShowBoardDropdown(true)}
      />

      <IconField
        {...focus}
        label="Organization Phone"
        icon={Phone}
        iconSize={20}
        focusKey="orgPhone"
        error={errors.orgPhone}
        placeholder="9876543210"
        value={form.orgPhone}
        onChangeText={v => {
          const digits = v.replace(/\D/g, '').slice(0, 10);
          form.setOrgPhone(digits);
          clearError('orgPhone');
        }}
        keyboardType="phone-pad"
        maxLength={10}
      />

      <AddressForm
        values={form.orgAddress}
        onChange={form.handleAddressChange}
        required={false}
        showHeader={false}
        collapsible
      />

      <OptionModal
        visible={showOrgTypeDropdown}
        title="Select Organization Type"
        options={ORGANIZATION_TYPES}
        value={form.orgType}
        onSelect={value => {
          form.setOrgType(value);
          clearError('orgType');
        }}
        onClose={() => setShowOrgTypeDropdown(false)}
      />

      <OptionModal
        visible={showBoardDropdown}
        title="Select Board Affiliation"
        options={BOARD_AFFILIATIONS}
        value={form.boardAffiliation}
        onSelect={form.setBoardAffiliation}
        onClose={() => setShowBoardDropdown(false)}
      />

      <View style={styles.buttonRow}>
        <BackButton onPress={form.goBack} />
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={form.handleOrgDetailsSubmit}
        >
          <Text style={styles.primaryButtonText}>Continue</Text>
          <ArrowRight size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

/** Step 3: the administrator's details. */
export function AdminStep({ form }: StepProps) {
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);
  const {
    errors,
    clearError,
    focusedInput,
    setFocusedInput,
    phoneNumber,
    phoneOtpSent,
    phoneOtpVerified,
    canTeachSubject,
    isLoading,
  } = form;
  const focus = { focusedInput, setFocusedInput };

  return (
    <Animated.View entering={FadeInUp.duration(400)} style={styles.stepContent}>
      <IconField
        {...focus}
        label="First Name *"
        icon={User}
        iconSize={18}
        focusKey="firstName"
        error={errors.firstName}
        smallError
        placeholder="John"
        value={form.firstName}
        onChangeText={v => {
          form.setFirstName(v);
          clearError('firstName');
        }}
        autoCapitalize="words"
      />
      <IconField
        {...focus}
        label="Last Name *"
        icon={User}
        iconSize={18}
        focusKey="lastName"
        error={errors.lastName}
        smallError
        placeholder="Doe"
        value={form.lastName}
        onChangeText={v => {
          form.setLastName(v);
          clearError('lastName');
        }}
        autoCapitalize="words"
      />

      <IconField
        {...focus}
        label="Phone Number (Optional)"
        icon={Phone}
        iconSize={20}
        focusKey="phone"
        error={errors.phoneNumber}
        placeholder="9876543210"
        value={phoneNumber}
        onChangeText={form.changePhoneNumber}
        keyboardType="phone-pad"
        maxLength={10}
        editable={!phoneOtpVerified}
        trailing={
          <>
            {!!phoneNumber && !phoneOtpVerified && (
              <TouchableOpacity
                onPress={() => void form.handleSendPhoneOtp()}
                disabled={isLoading}
              >
                <Text style={styles.inlineActionText}>
                  {phoneOtpSent ? 'Resend' : 'Send OTP'}
                </Text>
              </TouchableOpacity>
            )}
            {phoneOtpVerified && (
              <CheckCircle2 size={20} color={Colors.success[500]} />
            )}
          </>
        }
      >
        {!!phoneNumber && !phoneOtpVerified && !errors.phoneNumber && (
          <Text style={styles.otpHint}>
            Verification is optional. You can register now and verify this
            number later from your dashboard.
          </Text>
        )}

        {phoneOtpSent && !phoneOtpVerified && (
          <View style={styles.otpCard}>
            <View style={styles.otpRow}>
              <TextInput
                style={styles.otpInput}
                placeholder="000000"
                placeholderTextColor={Colors.gray[400]}
                value={form.phoneOtp}
                onChangeText={form.setPhoneOtp}
                keyboardType="number-pad"
                maxLength={6}
              />
              <TouchableOpacity
                style={styles.verifyButton}
                onPress={() => void form.handleVerifyPhoneOtp()}
                disabled={isLoading}
              >
                <Text style={styles.verifyButtonText}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </IconField>

      <DropdownField
        label={`Gender${canTeachSubject ? ' *' : ''}`}
        options={GENDER_OPTIONS}
        value={form.gender}
        placeholder="Select gender"
        error={errors.gender}
        smallError
        onPress={() => setShowGenderDropdown(true)}
      />

      <OptionModal
        visible={showGenderDropdown}
        title="Select Gender"
        options={GENDER_OPTIONS}
        value={form.gender}
        onSelect={value => {
          form.setGender(value);
          clearError('gender');
        }}
        onClose={() => setShowGenderDropdown(false)}
      />

      <Text style={styles.sectionSubtitle}>
        No password needed now. Once EduCard approves your organization, we'll
        email you a link to set your password.
      </Text>

      <TouchableOpacity
        style={styles.toggleContainer}
        onPress={() => form.setCanTeachSubject(!canTeachSubject)}
      >
        <View
          style={[styles.checkbox, canTeachSubject && styles.checkboxChecked]}
        >
          {canTeachSubject && <CheckCircle2 size={16} color="#fff" />}
        </View>
        <Text style={styles.toggleText}>
          I can also teach a subject (create my teacher profile)
        </Text>
      </TouchableOpacity>

      {canTeachSubject && (
        <IconField
          {...focus}
          label="Employee ID *"
          icon={Shield}
          iconSize={18}
          focusKey="employeeId"
          error={errors.employeeId}
          smallError
          placeholder="EMP-001"
          value={form.employeeId}
          onChangeText={v => {
            form.setEmployeeId(v);
            clearError('employeeId');
          }}
          autoCapitalize="characters"
        />
      )}

      <View style={styles.buttonRow}>
        <BackButton onPress={form.goBack} />
        <TouchableOpacity
          style={[
            styles.primaryButton,
            styles.successButton,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={() => {
            form.handleRegistrationSubmit();
          }}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.primaryButtonText}>
                Complete Registration
              </Text>
              <CheckCircle2 size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}
