import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { LinearGradient } from '@/lib/linear-gradient';

import { ProgressSteps, SIGNUP_STEP_HEADINGS } from './signup-components';
import { AdminStep, EmailStep, OrgDetailsStep } from './signup-steps';
import { styles } from './signup-styles';
import { useSignupForm } from './use-signup-form';

const logoImage: ImageSourcePropType =
  require('../../../assets/images/educard-logo.jpg') as ImageSourcePropType;

export default function SignupScreen() {
  const form = useSignupForm();
  const { currentStep } = form;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#f8fafc', '#f1f5f9', '#eef2f7']}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid
        extraScrollHeight={32}
      >
        <Animated.View
          entering={FadeInDown.delay(100).duration(500)}
          style={styles.header}
        >
          <View style={styles.logoContainer}>
            <Image
              source={logoImage}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.title}>Sign up Account</Text>
          <Text style={styles.subtitle}>
            {SIGNUP_STEP_HEADINGS[currentStep - 1]}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(500)}>
          <ProgressSteps currentStep={currentStep} />
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(300).duration(500)}
          style={styles.formCard}
        >
          {currentStep === 1 && <EmailStep form={form} />}
          {currentStep === 2 && <OrgDetailsStep form={form} />}
          {currentStep === 3 && <AdminStep form={form} />}
        </Animated.View>
      </KeyboardAwareScrollView>
      {form.modalElement}
    </View>
  );
}
