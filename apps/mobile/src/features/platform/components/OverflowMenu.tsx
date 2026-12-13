/**
 * The ⋮ button in a platform screen header. High-impact actions (reject a school, …)
 * live here instead of on the page, so they are never tapped by accident; each action
 * still asks for confirmation itself.
 */

import { type PlatformTone } from '@educard/shared';
import { MoreVertical, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TONE_COLORS } from './ToneBadge';

export interface OverflowAction {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Colour of the icon chip; destructive actions are rose. */
  tone?: PlatformTone;
  destructive?: boolean;
  onPress: () => void;
}

export function OverflowMenu({
  actions,
  title = 'Actions',
}: Readonly<{ actions: OverflowAction[]; title?: string }>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  if (actions.length === 0) {
    return null;
  }
  const choose = (action: OverflowAction) => {
    setOpen(false);
    action.onPress();
  };

  return (
    <>
      <TouchableOpacity
        style={styles.trigger}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="More actions"
      >
        <MoreVertical size={20} color="#fff" />
      </TouchableOpacity>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}
          >
            <Text style={styles.title}>{title}</Text>
            {actions.map(action => {
              const Icon = action.icon;
              const toneName = action.tone ?? 'violet';
              const tone = TONE_COLORS[action.destructive ? 'rose' : toneName];
              const color = action.destructive ? tone.text : '#0f172a';
              return (
                <TouchableOpacity
                  key={action.key}
                  style={styles.item}
                  onPress={() => choose(action)}
                >
                  <View style={[styles.itemIcon, { backgroundColor: tone.bg }]}>
                    <Icon size={18} color={tone.text} />
                  </View>
                  <Text style={[styles.itemText, { color }]}>
                    {action.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={styles.cancel}
              onPress={() => setOpen(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15,23,42,0.45)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { fontSize: 15, fontWeight: '600' },
  cancel: { paddingVertical: 14, alignItems: 'center' },
  cancelText: { fontSize: 15, fontWeight: '700', color: '#64748b' },
});
