/**
 * Form sections shared by the create and edit homework screens. Each block
 * takes its values and setters as props; `delay` is the entry-animation delay
 * of the block's first section.
 */

import {
  Colors,
  HOMEWORK_PRIORITY_OPTIONS,
  SUBMISSION_TYPE_OPTIONS,
} from '@educard/shared';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Link,
  Save,
  type LucideIcon,
} from 'lucide-react-native';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { styles } from './homework-form-styles';

interface OptionChipsProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}

function OptionChips({ value, onChange, options }: Readonly<OptionChipsProps>) {
  return (
    <View style={styles.chipRow}>
      {options.map(option => (
        <TouchableOpacity
          key={option.value}
          style={[styles.chip, value === option.value && styles.chipSelected]}
          onPress={() => onChange(option.value)}
        >
          <Text
            style={[
              styles.chipText,
              value === option.value && styles.chipTextSelected,
            ]}
          >
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

interface IconInputSectionProps {
  delay: number;
  label: string;
  icon: LucideIcon;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  error?: string;
  inputProps?: Partial<ComponentProps<typeof TextInput>>;
}

function IconInputSection({
  delay,
  label,
  icon: Icon,
  value,
  onChangeText,
  placeholder,
  error,
  inputProps,
}: Readonly<IconInputSectionProps>) {
  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={styles.section}>
      <Text style={[styles.sectionTitle, !!error && styles.sectionTitleError]}>
        {label}
      </Text>
      <View style={[styles.inputWrapper, !!error && styles.inputWrapperError]}>
        <Icon size={18} color={error ? '#ef4444' : Colors.gray[400]} />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.gray[400]}
          value={value}
          onChangeText={onChangeText}
          {...inputProps}
        />
      </View>
      {!!error && (
        <View style={styles.errorRow}>
          <AlertCircle size={13} color="#ef4444" />
          <Text style={styles.fieldErrorText}>{error}</Text>
        </View>
      )}
    </Animated.View>
  );
}

interface TextAreaSectionProps {
  delay: number;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  lines: number;
}

function TextAreaSection({
  delay,
  label,
  value,
  onChangeText,
  placeholder,
  lines,
}: Readonly<TextAreaSectionProps>) {
  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={styles.section}>
      <Text style={styles.sectionTitle}>{label}</Text>
      <TextInput
        style={styles.textArea}
        placeholder={placeholder}
        placeholderTextColor={Colors.gray[400]}
        value={value}
        onChangeText={onChangeText}
        multiline
        numberOfLines={lines}
        textAlignVertical="top"
      />
    </Animated.View>
  );
}

const MAX_LENGTH_255 = { maxLength: 255 } as const;
const URL_INPUT = { keyboardType: 'url', autoCapitalize: 'none' } as const;

interface DetailsFieldsProps {
  delay: number;
  chapter: string;
  onChapterChange: (value: string) => void;
  title: string;
  onTitleChange: (value: string) => void;
  titleError?: string;
  description: string;
  onDescriptionChange: (value: string) => void;
  instructions: string;
  onInstructionsChange: (value: string) => void;
}

export function HomeworkDetailsFields(props: Readonly<DetailsFieldsProps>) {
  const { delay } = props;
  return (
    <>
      <IconInputSection
        delay={delay}
        label="Chapter / Unit"
        icon={BookOpen}
        value={props.chapter}
        onChangeText={props.onChapterChange}
        placeholder="e.g., Chapter 5 - Photosynthesis"
        inputProps={MAX_LENGTH_255}
      />
      <IconInputSection
        delay={delay + 25}
        label="Title *"
        icon={BookOpen}
        value={props.title}
        onChangeText={props.onTitleChange}
        placeholder="e.g., Chapter 5 Exercises"
        error={props.titleError}
        inputProps={MAX_LENGTH_255}
      />
      <TextAreaSection
        delay={delay + 75}
        label="Description"
        value={props.description}
        onChangeText={props.onDescriptionChange}
        placeholder="Brief description of the homework..."
        lines={3}
      />
      <TextAreaSection
        delay={delay + 125}
        label="Instructions"
        value={props.instructions}
        onChangeText={props.onInstructionsChange}
        placeholder="Detailed instructions for students..."
        lines={4}
      />
    </>
  );
}

export function HomeworkDueTimeField({
  value,
  onChange,
}: Readonly<{
  value: string;
  onChange: (value: string) => void;
}>) {
  return (
    <View style={styles.timeRow}>
      <Text style={styles.inputLabel}>Due Time</Text>
      <View style={styles.inputWrapper}>
        <Clock size={18} color={Colors.gray[400]} />
        <TextInput
          style={styles.input}
          placeholder="17:00"
          placeholderTextColor={Colors.gray[400]}
          value={value}
          onChangeText={onChange}
          keyboardType="numbers-and-punctuation"
        />
      </View>
    </View>
  );
}

interface OptionsFieldsProps {
  delay: number;
  priority: string;
  onPriorityChange: (value: string) => void;
  submissionType: string;
  onSubmissionTypeChange: (value: string) => void;
  referenceLink: string;
  onReferenceLinkChange: (value: string) => void;
  referenceLinkError?: string;
}

export function HomeworkOptionsFields(props: Readonly<OptionsFieldsProps>) {
  const { delay, priority } = props;
  return (
    <>
      <Animated.View entering={FadeInDown.delay(delay)} style={styles.section}>
        <Text style={styles.sectionTitle}>Priority</Text>
        <View style={styles.priorityContainer}>
          {HOMEWORK_PRIORITY_OPTIONS.map(option => {
            const selected = priority === option.value;
            const textColor = selected ? '#fff' : option.color;
            return (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.priorityChip,
                  { borderColor: option.color },
                  selected && { backgroundColor: option.color },
                ]}
                onPress={() => props.onPriorityChange(option.value)}
              >
                <Text style={[styles.priorityChipText, { color: textColor }]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(delay + 50)}
        style={styles.section}
      >
        <Text style={styles.sectionTitle}>Submission Type</Text>
        <OptionChips
          value={props.submissionType}
          onChange={props.onSubmissionTypeChange}
          options={SUBMISSION_TYPE_OPTIONS}
        />
      </Animated.View>

      <IconInputSection
        delay={delay + 100}
        label="Reference Link"
        icon={Link}
        value={props.referenceLink}
        onChangeText={props.onReferenceLinkChange}
        placeholder="https://example.com/resource"
        error={props.referenceLinkError}
        inputProps={URL_INPUT}
      />
    </>
  );
}

export function HomeworkStatusField({
  delay,
  ...chips
}: OptionChipsProps & { delay: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={styles.section}>
      <Text style={styles.sectionTitle}>Status</Text>
      <OptionChips {...chips} />
    </Animated.View>
  );
}

interface SubmitFooterProps {
  bottomInset: number;
  canSubmit: boolean;
  isPending: boolean;
  isUploading: boolean;
  onPress: () => void;
  label: string;
  pendingLabel: string;
  fileCount: number;
  fileWord: string;
}

export function HomeworkSubmitFooter({
  bottomInset,
  canSubmit,
  isPending,
  isUploading,
  onPress,
  label,
  pendingLabel,
  fileCount,
  fileWord,
}: Readonly<SubmitFooterProps>) {
  const busy = isPending || isUploading;
  return (
    <View style={[styles.footer, { paddingBottom: bottomInset + 16 }]}>
      <TouchableOpacity
        style={[
          styles.submitBtn,
          (!canSubmit || busy) && styles.submitBtnDisabled,
        ]}
        onPress={onPress}
        disabled={!canSubmit || busy}
      >
        {busy ? (
          <>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.submitBtnText}>
              {isUploading ? 'Uploading...' : pendingLabel}
            </Text>
          </>
        ) : (
          <>
            <Save size={18} color="#fff" />
            <Text style={styles.submitBtnText}>
              {label}
              {fileCount > 0 ? ` (${fileCount} ${fileWord})` : ''}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}
