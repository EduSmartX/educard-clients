/**
 * FormDropdown - Reusable searchable modal picker for selecting from a list
 * Used for class master, blood group, class teacher, etc.
 */

import {
  ChevronDown,
  Search,
  X,
  Check,
  AlertCircle,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Lists this short show every option at once, so they get no search box (and no keyboard). */
const SEARCH_MIN_OPTIONS = 9;

interface Option {
  value: string;
  label: string;
}

interface FormDropdownProps {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  loading?: boolean;
  emptyMessage?: string;
}

/**
 * The options open in a bottom sheet (max 70% high) with the search input near the top,
 * so it is never obscured. Android gets no JS 'height' resize, which would fight the
 * Modal's slide-in animation and the autoFocus keyboard opening at once, and flicker.
 */
export function FormDropdown({
  label,
  options,
  value,
  onChange,
  error,
  required,
  placeholder = 'Select...',
  searchable = true,
  disabled,
  loading,
  emptyMessage = 'No options found',
}: FormDropdownProps) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const insets = useSafeAreaInsets();

  const selectedLabel = options.find(o => o.value === value)?.label;
  const showSearch = searchable && options.length >= SEARCH_MIN_OPTIONS;
  const filtered =
    showSearch && search
      ? options.filter(o =>
          o.label.toLowerCase().includes(search.toLowerCase()),
        )
      : options;

  const handleSelect = (val: string) => {
    Keyboard.dismiss();
    onChange(val);
    setVisible(false);
    setSearch('');
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, error && styles.labelError]}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>
      <TouchableOpacity
        style={[
          styles.trigger,
          error && styles.triggerError,
          disabled && styles.triggerDisabled,
        ]}
        onPress={() => !disabled && setVisible(true)}
        activeOpacity={0.7}
      >
        <Text
          style={[styles.triggerText, !selectedLabel && styles.placeholder]}
          numberOfLines={1}
        >
          {loading ? 'Loading...' : (selectedLabel ?? placeholder)}
        </Text>
        <ChevronDown size={18} color={error ? '#ef4444' : '#94a3b8'} />
      </TouchableOpacity>
      {!!error && (
        <View style={styles.errorRow}>
          <AlertCircle size={13} color="#ef4444" />
          <Text style={styles.error}>{error}</Text>
        </View>
      )}

      {visible && (
        <Modal
          visible={visible}
          animationType="slide"
          transparent
          statusBarTranslucent
          onRequestClose={() => {
            setVisible(false);
            setSearch('');
          }}
        >
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={[styles.modal, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{label}</Text>
                <TouchableOpacity
                  onPress={() => {
                    setVisible(false);
                    setSearch('');
                  }}
                >
                  <X size={24} color="#64748b" />
                </TouchableOpacity>
              </View>

              {showSearch && (
                <View style={styles.searchBox}>
                  <Search size={18} color="#94a3b8" />
                  <TextInput
                    style={styles.searchInput}
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search..."
                    placeholderTextColor="#94a3b8"
                    autoFocus
                  />
                </View>
              )}

              {/* A tap on an option selects it even while the keyboard is open (by default
                  the first tap only hides the keyboard, the sheet shrinks and the option
                  moves, so it took a second tap). */}
              <FlatList
                data={filtered}
                keyExtractor={item => item.value}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                renderItem={({ item }) => {
                  const selected = item.value === value;
                  return (
                    <TouchableOpacity
                      style={[styles.option, selected && styles.optionSelected]}
                      onPress={() => handleSelect(item.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && styles.optionTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                      {selected && <Check size={18} color="#7c3aed" />}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <Text style={styles.empty}>{emptyMessage}</Text>
                }
              />

              {value ? (
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={() => {
                    onChange('');
                    setVisible(false);
                    setSearch('');
                  }}
                >
                  <Text style={styles.clearText}>Clear Selection</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '500', color: '#475569', marginBottom: 6 },
  labelError: { color: '#dc2626' },
  required: { color: '#ef4444' },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  triggerError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
    borderWidth: 1.5,
  },
  triggerDisabled: { opacity: 0.5 },
  triggerText: { fontSize: 14, color: '#1e293b', flex: 1, marginRight: 8 },
  placeholder: { color: '#94a3b8' },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginLeft: 4,
  },
  error: { fontSize: 12, color: '#ef4444', flex: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1e293b', paddingVertical: 4 },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  optionSelected: { backgroundColor: '#f5f3ff' },
  optionText: { fontSize: 15, color: '#334155' },
  optionTextSelected: { color: '#7c3aed', fontWeight: '600' },
  empty: { padding: 24, textAlign: 'center', color: '#94a3b8', fontSize: 15 },
  clearBtn: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#fef2f2',
  },
  clearText: { color: '#ef4444', fontWeight: '600', fontSize: 14 },
});
