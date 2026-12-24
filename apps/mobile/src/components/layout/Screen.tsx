/**
 * Screen Container Component
 * Handles safe area and common screen layout
 */

import React from 'react';
import { View, StatusBar } from 'react-native';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  safeArea?: boolean;
  statusBarStyle?: 'light' | 'dark' | 'auto';
  backgroundColor?: string;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  keyboardAvoiding?: boolean;
  contentContainerClassName?: string;
}

const BAR_STYLES = {
  light: 'light-content',
  dark: 'dark-content',
  auto: 'default',
} as const;

/** A scrollable screen needs no extra keyboard avoidance: KeyboardAwareScrollView does it. */
export function Screen({
  children,
  scrollable = false,
  safeArea = true,
  statusBarStyle = 'dark',
  backgroundColor = '#ffffff',
  edges = ['top'],
  keyboardAvoiding = false,
  contentContainerClassName = '',
}: Readonly<ScreenProps>) {
  const Container = safeArea ? SafeAreaView : View;
  const barStyle = BAR_STYLES[statusBarStyle];

  const content = scrollable ? (
    <KeyboardAwareScrollView
      className="flex-1"
      contentContainerClassName={`flex-grow ${contentContainerClassName}`}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
      extraScrollHeight={20}
    >
      {children}
    </KeyboardAwareScrollView>
  ) : (
    <View className={`flex-1 ${contentContainerClassName}`}>{children}</View>
  );

  const wrappedContent =
    keyboardAvoiding && !scrollable ? (
      <KeyboardAwareScrollView
        className="flex-1"
        enableOnAndroid
        extraScrollHeight={20}
        keyboardShouldPersistTaps="handled"
      >
        {content}
      </KeyboardAwareScrollView>
    ) : (
      content
    );

  return (
    <>
      <StatusBar barStyle={barStyle} />
      <Container className="flex-1" style={{ backgroundColor }} edges={edges}>
        {wrappedContent}
      </Container>
    </>
  );
}

export default Screen;
