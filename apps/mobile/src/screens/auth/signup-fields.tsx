/**
 * Input pieces repeated across the signup steps: an icon text field with focus and error
 * styling, a dropdown button with its option sheet, and an email code card.
 */
import { Colors } from '@educard/shared';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  X,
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

import { LinearGradient } from '@/lib/linear-gradient';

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
        {/* Taps inside the card must not reach the backdrop (which closes it). */}
        <TouchableOpacity activeOpacity={1} style={styles.dropdownModal}>
          <LinearGradient
            colors={[Colors.primary[600], Colors.primary[400]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.dropdownHeader}
          >
            <Text style={styles.dropdownTitle}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={10}
              style={styles.dropdownClose}
              accessibilityLabel="Close"
            >
              <X size={18} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>
          <FlatList
            data={options}
            keyExtractor={item => item.value}
            contentContainerStyle={styles.dropdownList}
            renderItem={({ item }) => {
              const selected = value === item.value;
              return (
                <TouchableOpacity
                  style={[
                    styles.dropdownItem,
                    selected && styles.dropdownItemSelected,
                  ]}
                  onPress={() => {
                    onSelect(item.value);
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      selected && styles.dropdownItemTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {selected && <Check size={18} color={Colors.primary[600]} />}
                </TouchableOpacity>
              );
            }}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export function EmailOtpCard({
  label,
  value,
  onChangeText,
  verified,
  hint,
}: Readonly<{
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  verified: boolean;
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
          onChangeText={text => onChangeText(text.replace(/\D/g, ''))}
          keyboardType="number-pad"
          maxLength={6}
          editable={!verified}
        />
        {verified && (
          <View style={styles.otpVerifiedIcon}>
            <CheckCircle2 size={22} color={Colors.success[500]} />
          </View>
        )}
      </View>
      <Text style={styles.otpHint}>
        {verified ? `${hint} · verified` : hint}
      </Text>
    </View>
  );
}
