import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { FamilyProfilesText } from '@educard/shared';
import { GraduationCap, LogIn } from 'lucide-react';
import { authApi, type ProfileSummary } from '@/lib/api/auth-api';
import { ROUTES } from '@/constants/app-config';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface SwitchProfileDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * Lets a student pick another active student profile that shares the same
 * login email, then switches the current session to it. Profiles that do not
 * share one password (Sync Profiles) ask for the other student's password.
 */
export function SwitchProfileDialog({ open, onOpenChange }: SwitchProfileDialogProps) {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [passwordProfile, setPasswordProfile] = useState<ProfileSummary | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setPasswordProfile(null);
    setIsLoading(true);
    authApi
      .getLinkedProfiles()
      .then(setProfiles)
      .catch(() => {
        toast.error('Unable to load linked profiles.');
      })
      .finally(() => setIsLoading(false));
  }, [open]);

  /** Switch, or return why it was refused. */
  const switchTo = async (profile: ProfileSummary, password?: string): Promise<string | null> => {
    setSwitchingId(profile.public_id);
    try {
      await authApi.switchProfile({ user_public_id: profile.public_id, password });
      toast.success(`Switched to ${profile.full_name}.`);
      // Full page reload (rather than client-side navigate) so all auth
      // context / React Query caches reset for the newly-switched profile.
      globalThis.location.href = ROUTES.STUDENT.DASHBOARD;
      return null;
    } catch (error) {
      setSwitchingId(null);
      const apiError = error as { response?: { data?: { message?: string } } };
      return apiError?.response?.data?.message || FamilyProfilesText.SWITCH_FAILED;
    }
  };

  const handleSelect = async (profile: ProfileSummary) => {
    if (profile.is_current) {
      onOpenChange(false);
      return;
    }
    if (profile.requires_password) {
      setPasswordProfile(profile);
      return;
    }
    const error = await switchTo(profile);
    if (error) {
      toast.error(error);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      );
    }
    if (passwordProfile) {
      return (
        <PasswordStep
          profile={passwordProfile}
          currentName={profiles.find((profile) => profile.is_current)?.full_name ?? ''}
          isSwitching={switchingId !== null}
          onBack={() => setPasswordProfile(null)}
          onSubmit={(password) => switchTo(passwordProfile, password)}
        />
      );
    }
    return (
      <div className="space-y-2">
        {profiles.map((profile) => (
          <ProfileRow
            key={profile.public_id}
            profile={profile}
            switchingId={switchingId}
            onSelect={handleSelect}
          />
        ))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Switch Profile</DialogTitle>
          <DialogDescription>{FamilyProfilesText.INTRO}</DialogDescription>
        </DialogHeader>
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
}

interface ProfileRowProps {
  readonly profile: ProfileSummary;
  readonly switchingId: string | null;
  readonly onSelect: (profile: ProfileSummary) => Promise<void>;
}

function ProfileRow({ profile, switchingId, onSelect }: ProfileRowProps) {
  const canSwitch = !profile.is_current && !profile.unavailable_reason;
  return (
    <button
      type="button"
      disabled={switchingId !== null || Boolean(profile.unavailable_reason)}
      onClick={() => void onSelect(profile)}
      className="flex w-full items-center justify-between rounded-xl border-2 border-slate-200 bg-white p-3 text-left transition-all hover:border-teal-400 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {profile.full_name}
            {profile.is_current && (
              <span className="ml-2 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
                Current
              </span>
            )}
          </p>
          {!!profile.school_name && (
            <p className="text-xs font-medium text-slate-700">{profile.school_name}</p>
          )}
          <p className="text-xs text-slate-500">
            {profile.class_name}
            {profile.roll_number ? ` · Roll No. ${profile.roll_number}` : ''}
          </p>
          {!!profile.unavailable_reason && (
            <p className="mt-1 text-xs text-red-600">{profile.unavailable_reason}</p>
          )}
        </div>
      </div>
      {canSwitch && (
        <span className="flex flex-shrink-0 items-center gap-2 px-3 text-sm font-medium text-teal-700">
          {switchingId === profile.public_id ? (
            'Switching...'
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              Switch
            </>
          )}
        </span>
      )}
    </button>
  );
}

interface PasswordStepProps {
  readonly profile: ProfileSummary;
  readonly currentName: string;
  readonly isSwitching: boolean;
  readonly onBack: () => void;
  readonly onSubmit: (password: string) => Promise<string | null>;
}

function PasswordStep({ profile, currentName, isSwitching, onBack, onSubmit }: PasswordStepProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password) {
      setError(FamilyProfilesText.PASSWORD_REQUIRED);
      return;
    }
    setError(null);
    const message = await onSubmit(password);
    setPassword('');
    setError(message);
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        {FamilyProfilesText.SIGN_OUT_NOTICE(currentName, profile.full_name)}
      </p>
      <div className="space-y-2">
        <Label htmlFor="switch-profile-password">
          {FamilyProfilesText.PASSWORD_LABEL(profile.full_name)}
        </Label>
        <Input
          id="switch-profile-password"
          type="password"
          autoComplete="new-password"
          autoFocus
          value={password}
          disabled={isSwitching}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'switch-profile-password-error' : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />
        {!!error && (
          <p id="switch-profile-password-error" role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="brandOutline" disabled={isSwitching} onClick={onBack}>
          Back
        </Button>
        <Button type="submit" variant="brand" disabled={isSwitching}>
          {isSwitching ? 'Switching...' : 'Switch'}
        </Button>
      </div>
    </form>
  );
}
