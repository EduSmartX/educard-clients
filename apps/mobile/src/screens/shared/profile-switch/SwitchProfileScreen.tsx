import { Colors, FamilyProfilesText } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, LogIn, Check } from 'lucide-react-native';
import { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { getLinkedProfiles, type ProfileSummary } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { QUERY_KEYS } from '@/constants/config';
import { Screen } from '@/components/layout';
import { ScreenHeader } from '@/components/ui';
import { useAuthStore } from '@/lib/auth-store';
import { useToast } from '@/lib/toast-context';
import type { SharedStackNavigation } from '@/navigation/types';

/**
 * Switch to another student profile with the same login email. Profiles that do not share
 * one password (Sync Profiles) ask for the other student's password first. The list is
 * always refetched, because the password choice or a school's status can change.
 */
export default function SwitchProfileScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const switchProfile = useAuthStore(s => s.switchProfile);
  const { showToast } = useToast();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [passwordProfile, setPasswordProfile] = useState<ProfileSummary | null>(
    null,
  );

  const {
    data: profiles = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.linkedProfiles,
    queryFn: getLinkedProfiles,
    staleTime: 0,
  });

  // After a switch it returns to the tab root; the cleared query cache makes screens
  // refetch for the new profile.
  const handleSwitch = useCallback(
    async (profile: ProfileSummary, password?: string) => {
      if (profile.is_current) {
        return;
      }
      if (profile.requires_password && !password) {
        setPasswordProfile(profile);
        return;
      }
      setSwitchingId(profile.public_id);
      try {
        await switchProfile(profile.public_id, password);
        showToast({
          type: 'success',
          title: `Switched to ${profile.full_name}`,
        });
        navigation.popToTop();
      } catch (error) {
        showToast({
          type: 'error',
          title: 'Switch failed',
          message: getErrorMessage(error, FamilyProfilesText.SWITCH_FAILED),
        });
        setSwitchingId(null);
        void refetch();
      }
    },
    [switchProfile, showToast, navigation, refetch],
  );

  let content: React.ReactNode;
  if (isLoading) {
    content = (
      <View style={styles.centerBox}>
        <ActivityIndicator color={Colors.primary[600]} />
      </View>
    );
  } else if (isError) {
    content = (
      <View style={styles.centerBox}>
        <Text style={styles.errorText}>Unable to load linked profiles.</Text>
      </View>
    );
  } else if (profiles.length === 0) {
    content = (
      <View style={styles.centerBox}>
        <Text style={styles.emptyText}>No linked profiles found.</Text>
      </View>
    );
  } else if (passwordProfile) {
    content = (
      <PasswordStep
        profile={passwordProfile}
        currentName={profiles.find(p => p.is_current)?.full_name ?? ''}
        isSwitching={switchingId !== null}
        onBack={() => setPasswordProfile(null)}
        onSubmit={password => handleSwitch(passwordProfile, password)}
      />
    );
  } else {
    content = profiles.map(profile => (
      <ProfileRow
        key={profile.public_id}
        profile={profile}
        switchingId={switchingId}
        onSwitch={handleSwitch}
      />
    ));
  }

  return (
    <Screen safeArea={false} statusBarStyle="light" scrollable>
      <ScreenHeader title="Switch Profile" />

      <View style={styles.body}>
        <Text style={styles.intro}>{FamilyProfilesText.INTRO}</Text>

        {content}
      </View>
    </Screen>
  );
}

function ProfileRow({
  profile,
  switchingId,
  onSwitch,
}: Readonly<{
  profile: ProfileSummary;
  switchingId: string | null;
  onSwitch: (profile: ProfileSummary) => Promise<void>;
}>) {
  const isSwitching = switchingId === profile.public_id;
  const isUnavailable = !!profile.unavailable_reason;
  return (
    <TouchableOpacity
      style={[styles.row, isUnavailable && styles.disabled]}
      disabled={switchingId !== null || profile.is_current || isUnavailable}
      onPress={() => onSwitch(profile)}
    >
      <View style={styles.rowLeft}>
        <View style={styles.avatar}>
          <GraduationCap size={20} color={Colors.primary[600]} />
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{profile.full_name}</Text>
          {!!profile.school_name && (
            <Text style={styles.school}>{profile.school_name}</Text>
          )}
          <Text style={styles.meta}>
            {profile.class_name}
            {profile.roll_number
              ? ` \u00b7 Roll No. ${profile.roll_number}`
              : ''}
          </Text>
          {isUnavailable && (
            <Text style={styles.unavailable}>{profile.unavailable_reason}</Text>
          )}
        </View>
      </View>

      {!!profile.is_current && (
        <View style={styles.currentBadge}>
          <Check size={14} color={Colors.success[700]} />
          <Text style={styles.currentText}>Current</Text>
        </View>
      )}
      {!profile.is_current && !isUnavailable && (
        <View style={styles.switchBtn}>
          {isSwitching ? (
            <Text style={styles.switchText}>Switching...</Text>
          ) : (
            <>
              <LogIn size={16} color={Colors.primary[600]} />
              <Text style={styles.switchText}>Switch</Text>
            </>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

function PasswordStep({
  profile,
  currentName,
  isSwitching,
  onBack,
  onSubmit,
}: Readonly<{
  profile: ProfileSummary;
  currentName: string;
  isSwitching: boolean;
  onBack: () => void;
  onSubmit: (password: string) => Promise<void>;
}>) {
  const [password, setPassword] = useState('');
  const canSubmit = password.length > 0 && !isSwitching;

  const handleSubmit = async () => {
    if (!canSubmit) {
      return;
    }
    setPassword('');
    await onSubmit(password);
  };

  return (
    <View>
      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          {FamilyProfilesText.SIGN_OUT_NOTICE(currentName, profile.full_name)}
        </Text>
      </View>

      <Text style={styles.fieldLabel}>
        {FamilyProfilesText.PASSWORD_LABEL(profile.full_name)}
      </Text>
      <TextInput
        style={styles.input}
        accessibilityLabel={FamilyProfilesText.PASSWORD_LABEL(
          profile.full_name,
        )}
        placeholder="Enter password"
        placeholderTextColor={Colors.gray[400]}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        editable={!isSwitching}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={handleSubmit}
        returnKeyType="go"
      />

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.action, styles.backBtn]}
          disabled={isSwitching}
          onPress={onBack}
        >
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.action,
            styles.submitBtn,
            !canSubmit && styles.disabled,
          ]}
          disabled={!canSubmit}
          onPress={handleSubmit}
        >
          <Text style={styles.submitText}>
            {isSwitching ? 'Switching...' : 'Switch'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: 16,
  },
  disabled: {
    opacity: 0.6,
  },
  school: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.gray[700],
    marginTop: 2,
  },
  unavailable: {
    fontSize: 12,
    color: Colors.danger[600],
    marginTop: 4,
  },
  notice: {
    borderWidth: 1,
    borderColor: Colors.warning[200],
    backgroundColor: Colors.warning[50],
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.warning[900],
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.gray[700],
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.gray[900],
    backgroundColor: '#ffffff',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  backBtn: {
    borderWidth: 1,
    borderColor: Colors.gray[300],
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.gray[700],
  },
  submitBtn: {
    backgroundColor: Colors.primary[600],
  },
  submitText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  intro: {
    fontSize: 13,
    color: Colors.gray[500],
    marginBottom: 16,
    lineHeight: 18,
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    color: Colors.danger[600],
  },
  emptyText: {
    fontSize: 14,
    color: Colors.gray[400],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: Colors.gray[200],
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  meta: {
    fontSize: 12,
    color: Colors.gray[500],
    marginTop: 2,
  },
  currentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.success[50],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.success[700],
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  switchText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary[600],
  },
});
