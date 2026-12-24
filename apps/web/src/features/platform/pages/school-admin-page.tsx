/**
 * A school admin's console page: profile, account state, their school and recent sign-ins.
 * EduCard admins can email the set-password link again or sign the admin out everywhere;
 * agents (their own schools) see the page read-only, without sign-in IP addresses.
 */
import { useState } from 'react';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  History,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  ShieldCheck,
  Smartphone,
  UserRound,
} from 'lucide-react';
import type { PlatformLoginEvent, PlatformSchoolAdmin } from '@educard/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { SchoolStatusPill, StaffAvatar } from '../components/common';
import {
  BackLink,
  ConsoleButton as Button,
  ConsoleHeader,
  DetailList,
  EmptyState,
  InfoNote,
  LoadError,
  PageSkeleton,
  SectionCard,
  StatusPill,
  ToneBadge,
  type Tone,
} from '../components/console';
import { useResendSchoolAdminInvite, useSchoolAdmin, useSignOutSchoolAdmin } from '../hooks';
import { formatDateTime, formatNumber, formatRelative, humanize } from '../utils/platform-format';

const WEB_CLIENT = 'web';
const PRINCIPAL_LABEL = 'Principal';
const SCHOOL_ADMIN_LABEL = 'School admin';

function accountStatus(admin: PlatformSchoolAdmin): { tone: Tone; label: string } {
  if (!admin.is_active) {
    return { tone: 'slate', label: 'Inactive' };
  }
  if (!admin.password_set) {
    return { tone: 'amber', label: 'Password not set' };
  }
  return { tone: 'emerald', label: 'Active' };
}

function CheckBadge({ ok, yes, no }: Readonly<{ ok: boolean; yes: string; no: string }>) {
  return <ToneBadge tone={ok ? 'emerald' : 'amber'}>{ok ? yes : no}</ToneBadge>;
}

function LoginRow({ event, showIp }: Readonly<{ event: PlatformLoginEvent; showIp: boolean }>) {
  const Icon = event.client === WEB_CLIENT ? Monitor : Smartphone;
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-slate-50 text-slate-500">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-slate-900">{event.device}</p>
        <p className="text-3xs text-slate-500">
          {[event.method_label, showIp ? event.ip_address : ''].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-2xs text-slate-700">{formatRelative(event.created_at)}</p>
        <p className="text-3xs text-slate-400">{formatDateTime(event.created_at)}</p>
      </div>
    </li>
  );
}

function LoginHistory({
  admin,
  showIp,
}: Readonly<{ admin: PlatformSchoolAdmin; showIp: boolean }>) {
  const logins = admin.recent_logins ?? [];
  return (
    <SectionCard
      title="Sign-in history"
      description="Their latest sign-ins on the web and in the apps"
      icon={History}
      tone="blue"
    >
      {logins.length === 0 ? (
        <EmptyState
          icon={History}
          title="No sign-ins recorded yet"
          description="Sign-ins are recorded from this release on; earlier ones are only counted."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {logins.map((event) => (
            <LoginRow key={event.created_at} event={event} showIp={showIp} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function SignOutDialog({
  admin,
  open,
  onOpenChange,
}: Readonly<{ admin: PlatformSchoolAdmin; open: boolean; onOpenChange: (open: boolean) => void }>) {
  const signOut = useSignOutSchoolAdmin();
  return (
    <Dialog open={open} onOpenChange={(next) => !signOut.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Sign out on every device</DialogTitle>
          <DialogDescription className="text-xs">
            {admin.full_name} is signed out of the web and the apps right away and must sign in
            again. Their password does not change.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={signOut.isPending}
            onClick={() =>
              signOut.mutate(admin.public_id, { onSuccess: () => onOpenChange(false) })
            }
          >
            {signOut.isPending ? <Loader2 className="animate-spin" /> : <LogOut aria-hidden />}
            Sign out everywhere
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** School admins; avatars are keyed per admin so one failed photo never hides the next one's. */
export default function SchoolAdminPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { isEducardAdmin } = useRole();
  const { data: admin, isLoading, isError, refetch, isFetching } = useSchoolAdmin(id);
  const resendInvite = useResendSchoolAdminInvite();
  const [signingOut, setSigningOut] = useState(false);

  if (isLoading) {
    return <PageSkeleton />;
  }
  if (isError && !admin) {
    return <LoadError what="this school admin" onRetry={() => refetch()} retrying={isFetching} />;
  }
  if (!admin) {
    return (
      <EmptyState
        icon={UserRound}
        title="School admin not found"
        description="They may have been removed, or their school is not one of yours."
      />
    );
  }

  const school = admin.organization;
  const schoolPath = generatePath(ROUTES.PLATFORM.ORGANIZATION, { id: school.public_id });
  const role = admin.is_principal ? PRINCIPAL_LABEL : SCHOOL_ADMIN_LABEL;
  const status = accountStatus(admin);

  return (
    <div className="flex flex-col gap-4">
      <BackLink to={schoolPath} trail={['Schools', school.name, admin.full_name]} />

      <ConsoleHeader
        title={admin.full_name}
        icon={UserRound}
        description={[admin.designation || role, school.name, school.school_code]
          .filter(Boolean)
          .join(' · ')}
      >
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        {isEducardAdmin && admin.invite_pending && (
          <Button
            variant="outline"
            disabled={resendInvite.isPending}
            onClick={() => resendInvite.mutate(admin.public_id)}
          >
            {resendInvite.isPending ? <Loader2 className="animate-spin" /> : <Mail aria-hidden />}
            Resend set-password link
          </Button>
        )}
        {isEducardAdmin && admin.password_set && (
          <Button variant="outline" onClick={() => setSigningOut(true)}>
            <LogOut aria-hidden />
            Sign out everywhere
          </Button>
        )}
      </ConsoleHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <SectionCard title="Profile" icon={UserRound} tone="violet">
            <div className="mb-4 flex items-center gap-3">
              <StaffAvatar
                key={admin.public_id}
                name={admin.full_name}
                photoUrl={admin.photo_url}
                className="h-12 w-12"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{admin.full_name}</p>
                <p className="text-2xs text-slate-500">{role}</p>
              </div>
            </div>
            <DetailList
              items={[
                { label: 'Email', value: admin.email },
                { label: 'Phone', value: admin.phone },
                { label: 'Designation', value: admin.designation },
                { label: 'Gender', value: admin.gender ? humanize(admin.gender) : '' },
                { label: 'Username', value: admin.username },
                { label: 'Joined', value: formatDateTime(admin.joined_at) },
              ]}
            />
          </SectionCard>

          <LoginHistory admin={admin} showIp={isEducardAdmin} />
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <SectionCard title="Account" icon={ShieldCheck} tone="teal">
            <div className="mb-4 flex flex-wrap gap-1.5">
              <CheckBadge
                ok={admin.is_email_verified}
                yes="Email verified"
                no="Email not verified"
              />
              <CheckBadge
                ok={admin.is_mobile_verified}
                yes="Mobile verified"
                no="Mobile not verified"
              />
              <CheckBadge ok={admin.password_set} yes="Password set" no="Password not set" />
              {admin.force_password_reset && (
                <ToneBadge tone="amber">Must change password</ToneBadge>
              )}
            </div>
            <DetailList
              className="sm:grid-cols-1"
              items={[
                {
                  label: 'Last sign-in',
                  value: admin.last_login ? formatRelative(admin.last_login) : 'Never',
                },
                { label: 'Sign-ins', value: formatNumber(admin.login_count) },
                {
                  label: 'Password changed',
                  value: admin.password_changed_at ? formatDateTime(admin.password_changed_at) : '',
                },
                {
                  label: 'Signed out everywhere',
                  value: admin.sessions_revoked_at ? formatDateTime(admin.sessions_revoked_at) : '',
                },
              ]}
            />
            {admin.invite_pending && (
              <InfoNote className="mt-4">
                The school is approved but {admin.full_name} has not set a password from the emailed
                link yet.
              </InfoNote>
            )}
          </SectionCard>

          <SectionCard title="School" icon={Building2} tone="amber">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-slate-900">{school.name}</p>
                <SchoolStatusPill school={school} />
              </div>
              <p className="text-2xs text-slate-500">
                {[school.school_code, school.city, school.state].filter(Boolean).join(' · ')}
              </p>
              <Button variant="outline" className="w-full" onClick={() => navigate(schoolPath)}>
                <Building2 aria-hidden />
                Open school
              </Button>
            </div>
          </SectionCard>
        </aside>
      </div>

      {isEducardAdmin && (
        <SignOutDialog admin={admin} open={signingOut} onOpenChange={setSigningOut} />
      )}
    </div>
  );
}
