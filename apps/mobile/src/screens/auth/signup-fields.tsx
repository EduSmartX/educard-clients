/**
 * Input pieces repeated across the signup steps: an icon text field with focus and error
 * styling, a dropdown button with its option sheet, and an email code card.
 */
import { Colors } from '@educard/shared';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';

import { getIconColor } from './signup-components';
import { styles } from './signup-styles';

function FieldError({
  error,
  small,
}: Readonly<{ error?: string; small?: boolean }>) {
  if (!error) return null;
  return (
    <View style={styles.errorRow}>
      <AlertCircle size={small ? 12 : 14} color="#ef4444" />
      <Text style={small ? styles.errorTextSmall : styles.errorText}>
        {error}
      </Text>
    </View>
  );
}

interface IconFieldProps extends Omit<
  TextInputProps,
  'style' | 'onFocus' | 'onBlur'
> {
  label: string;
  icon: LucideIcon;
  iconSize: number;
  focusKey: string;
  focusedInput: string | null;
  setFocusedInput: (value: string | null) => void;
  error?: string;
  smallError?: boolean;
  trailing?: ReactNode;
  children?: ReactNode;
}

export function IconField({
  label,
  icon: Icon,
  iconSize,
  focusKey,
  focusedInput,
  setFocusedInput,
  error,
  smallError,
  trailing,
  children,
  ...inputProps
}: Readonly<IconFieldProps>) {
  const focused = focusedInput === focusKey;
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View
        style={[
          styles.inputContainer,
          focused && styles.inputFocused,
          !!error && styles.inputError,
        ]}
      >
        <Icon size={iconSize} color={getIconColor(!!error, focused)} />
        <TextInput
          style={styles.input}
          placeholderTextColor={Colors.gray[400]}
          onFocus={() => setFocusedInput(focusKey)}
          onBlur={() => setFocusedInput(null)}
          {...inputProps}
        />
        {trailing}
      </View>
      <FieldError error={error} small={smallError} />
      {children}
    </View>
  );
}

interface Option {
  value: string;
  label: string;
}

interface DropdownFieldProps {
  label: string;
  options: readonly Option[];
  value: string;
  placeholder: string;
  error?: string;
  smallError?: boolean;
  onPress: () => void;
}

export function DropdownField({
  label,
  options,
  value,
  placeholder,
  error,
  smallError,
  onPress,
}: Readonly<DropdownFieldProps>) {
  const selected = options.find(option => option.value === value);
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.dropdownButton, !!error && styles.inputError]}
        onPress={onPress}
      >
        <Text
          style={selected ? styles.dropdownText : styles.dropdownPlaceholder}
        >
          {selected?.label || placeholder}
        </Text>
        <ChevronDown size={20} color={Colors.gray[400]} />
      </TouchableOpacity>
      <FieldError error={error} small={smallError} />
    </View>
  );
}

interface OptionModalProps {
  visible: boolean;
  title: string;
  options: readonly Option[];
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

/** A fade-in option list; choosing an option selects it and closes the sheet. */
export function OptionModal({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}: Readonly<OptionModalProps>) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity
        style={styles.dropdownOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.dropdownModal}>
          <Text style={styles.dropdownTitle}>{title}</Text>
          <FlatList
            data={options}
            keyExtractor={item => item.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.dropdownItem,
                  value === item.value && styles.dropdownItemSelected,
                ]}
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    value === item.value && styles.dropdownItemTextSelected,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

export function EmailOtpCard({
  label,
  value,
  onChangeText,
  verified,
  isLoading,
  onVerify,
  hint,
}: Readonly<{
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  verified: boolean;
  isLoading: boolean;
  onVerify: () => void;
  hint: string;
}>) {
  return (
    <View style={styles.otpCard}>
      <Text style={styles.otpLabel}>{label}</Text>
      <View style={styles.otpRow}>
        <TextInput
          style={[styles.otpInput, verified && styles.otpInputVerified]}
          placeholder="000000"
          placeholderTextColor={Colors.gray[400]}
          value={value}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          maxLength={6}
          editable={!verified}
        />
        <TouchableOpacity
          style={[styles.verifyButton, verified && styles.verifyButtonSuccess]}
          onPress={onVerify}
          disabled={verified || isLoading}
        >
          {verified ? (
            <CheckCircle2 size={20} color="#fff" />
          ) : (
            <Text style={styles.verifyButtonText}>Verify</Text>
          )}
        </TouchableOpacity>
      </View>
      <Text style={styles.otpHint}>{hint}</Text>
    </View>
  );
}
