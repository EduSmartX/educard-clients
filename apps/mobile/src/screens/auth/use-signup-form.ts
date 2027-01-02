import {
  APP_INFO,
  MAX_APPROX_STUDENT_COUNT,
  REGISTRATION_SUBMITTED_TITLE,
  buildRegistrationSubmittedMessage,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';

import {
  sendOtps,
  verifyOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
  parseApiError,
  registerOrganization,
} from '@/api';
import type { OrganizationRegistrationData } from '@/api';
import type { AddressData } from '@/components/forms';
import { useModal } from '@/components/ui';
import type { AuthStackParamList } from '@/navigation/types';

import { isValidPhone } from './signup-components';

// Email entry and OTP verification share step 1, unlike the web flow.
export type SignupStep = 1 | 2 | 3;

const isValidEmail = (email: string) =>
  /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email);

function validateAdminFields(fields: {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  canTeachSubject: boolean;
  employeeId: string;
  gender: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!fields.firstName.trim()) {
    errors.firstName = 'First name is required';
  }
  if (!fields.lastName.trim()) {
    errors.lastName = 'Last name is required';
  }
  if (fields.phoneNumber && !isValidPhone(fields.phoneNumber)) {
    errors.phoneNumber = 'Phone must be a valid 10-digit mobile number';
  }
  if (fields.canTeachSubject && !fields.employeeId.trim()) {
    errors.employeeId = 'Employee ID is required';
  }
  if (fields.canTeachSubject && !fields.gender) {
    errors.gender = 'Gender is required';
  }
  return errors;
}

/** State, OTP checks and the final registration request for the signup steps. */
export function useSignupForm() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const modal = useModal();
  const [currentStep, setCurrentStep] = useState<SignupStep>(1);
  const [isLoading, setIsLoading] = useState(false);

  // Step 1: Emails
  const [adminEmail, setAdminEmail] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [useSameEmail, setUseSameEmail] = useState(false);
  const [otpsSent, setOtpsSent] = useState(false);

  // Step 1: OTP Verification
  const [adminOtp, setAdminOtp] = useState('');
  const [orgOtp, setOrgOtp] = useState('');
  const [adminOtpVerified, setAdminOtpVerified] = useState(false);
  const [orgOtpVerified, setOrgOtpVerified] = useState(false);

  // Step 2: Organization Details
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('');
  const [approxStudentCount, setApproxStudentCount] = useState('');
  const [orgPhone, setOrgPhone] = useState('');
  const [orgAddress, setOrgAddress] = useState<AddressData>({
    streetAddress: '',
    addressLine2: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
  });

  const handleAddressChange = useCallback(
    (field: keyof AddressData, value: string) => {
      setOrgAddress(prev => ({ ...prev, [field]: value }));
    },
    [],
  );

  // Step 3: Admin Details
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpVerified, setPhoneOtpVerified] = useState(false);
  const [canTeachSubject, setCanTeachSubject] = useState(true);
  const [employeeId, setEmployeeId] = useState('');
  const [gender, setGender] = useState('');

  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  // Field errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  };

  // Step 1: Send OTPs
  const handleSendOtps = useCallback(async () => {
    if (!adminEmail.trim() || !isValidEmail(adminEmail)) {
      modal.error('Error', 'Please enter a valid administrator email');
      return;
    }
    if (!useSameEmail && (!orgEmail.trim() || !isValidEmail(orgEmail))) {
      modal.error('Error', 'Please enter a valid organization email');
      return;
    }

    setIsLoading(true);
    try {
      const emailsToSend = useSameEmail
        ? [
            {
              email: adminEmail,
              category: 'admin' as const,
              purpose: 'organization_registration',
            },
          ]
        : [
            {
              email: adminEmail,
              category: 'admin' as const,
              purpose: 'organization_registration',
            },
            {
              email: orgEmail,
              category: 'organization' as const,
              purpose: 'organization_registration',
            },
          ];

      const response = await sendOtps(emailsToSend);

      if (!response.all_success) {
        const failedEmail = response.results.find(r => !r.success);
        modal.error(
          'Error',
          failedEmail?.message ?? 'Failed to send verification codes',
        );
        return;
      }

      if (useSameEmail) {
        setOrgEmail(adminEmail);
      }

      setOtpsSent(true);
      modal.success(
        'Verification Codes Sent',
        useSameEmail
          ? `Code sent to ${adminEmail}`
          : `Codes sent to ${adminEmail} and ${orgEmail}`,
      );
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error(
        'Error',
        apiError.message || 'Failed to send verification codes',
      );
    } finally {
      setIsLoading(false);
    }
  }, [adminEmail, orgEmail, useSameEmail, modal]);

  // Step 1: Verify OTPs
  const handleVerifyAdminOtp = useCallback(async (): Promise<boolean> => {
    if (adminOtp.length !== 6) {
      modal.error('Error', 'Please enter the 6-digit code');
      return false;
    }

    setIsLoading(true);
    try {
      const response = await verifyOtp(
        adminEmail,
        adminOtp,
        'organization_registration',
      );

      if (!response.success) {
        modal.error('Error', response.message || 'Invalid verification code');
        return false;
      }

      setAdminOtpVerified(true);
      if (useSameEmail) {
        setOrgOtpVerified(true);
      }
      return true;
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error('Error', apiError.message || 'Invalid verification code');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [adminOtp, adminEmail, useSameEmail, modal]);

  const handleVerifyOrgOtp = useCallback(async (): Promise<boolean> => {
    if (orgOtp.length !== 6) {
      modal.error('Error', 'Please enter the organization email code');
      return false;
    }

    setIsLoading(true);
    try {
      const response = await verifyOtp(
        orgEmail,
        orgOtp,
        'organization_registration',
      );

      if (!response.success) {
        modal.error('Error', response.message || 'Invalid verification code');
        return false;
      }

      setOrgOtpVerified(true);
      return true;
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error('Error', apiError.message || 'Invalid verification code');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [orgOtp, orgEmail, modal]);

  // One Continue button: checks any code not yet verified, then moves on.
  const handleVerificationContinue = useCallback(async () => {
    if (!adminOtpVerified && !(await handleVerifyAdminOtp())) {
      return;
    }
    if (!useSameEmail && !orgOtpVerified && !(await handleVerifyOrgOtp())) {
      return;
    }
    setCurrentStep(2);
  }, [
    useSameEmail,
    adminOtpVerified,
    orgOtpVerified,
    handleVerifyAdminOtp,
    handleVerifyOrgOtp,
  ]);

  // Step 3: Admin phone verification
  const handleSendPhoneOtp = useCallback(async () => {
    if (!isValidPhone(phoneNumber)) {
      setErrors(prev => ({
        ...prev,
        phoneNumber: 'Phone must be a valid 10-digit mobile number',
      }));
      return;
    }

    setIsLoading(true);
    try {
      const response = await sendPhoneOtp(phoneNumber);
      if (!response.success) {
        modal.error('Error', response.message || 'Failed to send OTP');
        return;
      }
      setPhoneOtpSent(true);
      modal.success('OTP sent', `Verification code sent to ${phoneNumber}`);
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error('Error', apiError.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  }, [phoneNumber, modal]);

  const handleVerifyPhoneOtp = useCallback(async () => {
    if (phoneOtp.length !== 6) {
      modal.error('Error', 'Please enter a 6-digit code');
      return;
    }

    setIsLoading(true);
    try {
      const response = await verifyPhoneOtp(phoneNumber, phoneOtp);
      if (!response.success) {
        modal.error('Error', response.message || 'Invalid verification code');
        return;
      }
      setPhoneOtpVerified(true);
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error('Error', apiError.message || 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  }, [phoneNumber, phoneOtp, modal]);

  const changePhoneNumber = (value: string) => {
    setPhoneNumber(value.replace(/\D/g, '').slice(0, 10));
    clearError('phoneNumber');
    setPhoneOtpSent(false);
    setPhoneOtpVerified(false);
    setPhoneOtp('');
  };

  // Step 2: Organization Details
  const handleOrgDetailsSubmit = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!orgName.trim()) {
      newErrors.orgName = 'Organization name is required';
    }
    if (!orgType) {
      newErrors.orgType = 'Please select organization type';
    }
    if (orgPhone && !isValidPhone(orgPhone)) {
      newErrors.orgPhone = 'Phone must be a valid 10-digit mobile number';
    }
    const count = Number(approxStudentCount);
    if (!approxStudentCount) {
      newErrors.approxStudentCount =
        'Approximate number of students is required';
    } else if (count < 1 || count > MAX_APPROX_STUDENT_COUNT) {
      newErrors.approxStudentCount = `Enter a number between 1 and ${MAX_APPROX_STUDENT_COUNT}`;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setCurrentStep(3);
  }, [orgName, orgType, orgPhone, approxStudentCount]);

  // Step 3: Final Registration
  const handleRegistrationSubmit = useCallback(async () => {
    const newErrors = validateAdminFields({
      firstName,
      lastName,
      phoneNumber,
      canTeachSubject,
      employeeId,
      gender,
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    setIsLoading(true);
    try {
      const registrationData: OrganizationRegistrationData = {
        organization_info: {
          name: orgName.trim(),
          type: orgType,
          email: useSameEmail ? adminEmail : orgEmail,
          phone_number: orgPhone.trim() || '',
          approx_student_count: Number(approxStudentCount) || null,
        },
        admin_info: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: adminEmail,
          notification_opt_in: true,
          can_teach_subject: canTeachSubject,
          phone_number: phoneNumber.trim() || undefined,
          gender: gender || undefined,
        },
      };

      if (canTeachSubject) {
        registrationData.teacher_info = {
          employee_id: employeeId.trim(),
        };
      }

      const hasAddress =
        orgAddress.streetAddress ||
        orgAddress.city ||
        orgAddress.state ||
        orgAddress.zipCode;
      if (hasAddress) {
        registrationData.address_info = {
          street_address: orgAddress.streetAddress ?? '',
          address_line_2: orgAddress.addressLine2 ?? undefined,
          city: orgAddress.city ?? '',
          state: orgAddress.state ?? '',
          zip_code: orgAddress.zipCode ?? '',
          country: orgAddress.country ?? 'India',
        };
      }

      const response = await registerOrganization(registrationData);

      if (response.success) {
        modal.success(
          REGISTRATION_SUBMITTED_TITLE,
          buildRegistrationSubmittedMessage(orgName, APP_INFO.NAME),
          () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] }),
        );
      } else {
        modal.error(
          'Registration Failed',
          response.message || 'Please try again.',
        );
      }
    } catch (error) {
      const apiError = parseApiError(error);
      modal.error(
        'Registration Failed',
        apiError.message || 'Something went wrong. Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    firstName,
    lastName,
    canTeachSubject,
    employeeId,
    gender,
    orgName,
    orgType,
    orgEmail,
    orgPhone,
    approxStudentCount,
    orgAddress,
    adminEmail,
    useSameEmail,
    phoneNumber,
    navigation,
    modal,
  ]);

  const goBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => (prev - 1) as SignupStep);
    } else {
      navigation.goBack();
    }
  };

  return {
    navigation,
    modalElement: modal.modalElement,
    currentStep,
    isLoading,
    adminEmail,
    setAdminEmail,
    orgEmail,
    setOrgEmail,
    useSameEmail,
    setUseSameEmail,
    otpsSent,
    adminOtp,
    setAdminOtp,
    orgOtp,
    setOrgOtp,
    adminOtpVerified,
    orgOtpVerified,
    orgName,
    setOrgName,
    orgType,
    setOrgType,
    approxStudentCount,
    setApproxStudentCount,
    orgPhone,
    setOrgPhone,
    orgAddress,
    handleAddressChange,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    phoneNumber,
    changePhoneNumber,
    phoneOtp,
    setPhoneOtp,
    phoneOtpSent,
    phoneOtpVerified,
    canTeachSubject,
    setCanTeachSubject,
    employeeId,
    setEmployeeId,
    gender,
    setGender,
    focusedInput,
    setFocusedInput,
    errors,
    clearError,
    handleSendOtps,
    handleVerifyAdminOtp,
    handleVerifyOrgOtp,
    handleVerificationContinue,
    handleSendPhoneOtp,
    handleVerifyPhoneOtp,
    handleOrgDetailsSubmit,
    handleRegistrationSubmit,
    goBack,
  };
}

export type SignupForm = ReturnType<typeof useSignupForm>;
