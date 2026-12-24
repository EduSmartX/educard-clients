import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Camera,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  NotebookPen,
  Trash2,
  Upload,
  UserCog,
  UserRound,
} from 'lucide-react';
import {
  EDUCARD_ROLE_OPTIONS,
  FULL_PHOTO_CROP,
  GENDER_OPTIONS,
  STAFF_DESIGNATION_MASTER,
  STAFF_PHOTO_MAX_MB,
  designationForRole,
  designationOptions,
  getFieldErrors,
  supervisorOptions,
  type EducardStaff,
} from '@educard/shared';
import { CameraCaptureDialog } from '@/components/form/camera-capture-dialog';
import { usePhotoCropper } from '@/components/form/photo-crop-dialog';
import { PhotoRules } from '@/components/form/photo-rules';
import { ROUTES } from '@/constants/app-config';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { cn } from '@/lib/utils';
import { NameAvatar, StaffStatusPill, TerritoryMultiSelect } from '../components/common';
import {
  BackLink,
  ConsoleButton as Button,
  ConsoleField as Field,
  ConsoleHeader,
  ConsoleInput as Input,
  ConsoleSearchSelect,
  ConsoleTextarea as Textarea,
  InfoNote,
  PageSkeleton,
  SectionCard,
  StickyActionBar,
  useGoBack,
} from '../components/console';
import {
  useMasterRecords,
  useObjectUrl,
  useResendStaffInvite,
  useSaveStaff,
  useSaveStaffPhoto,
  useStaff,
  useStaffMember,
} from '../hooks';
import {
  EMPTY_STAFF,
  formToPayload,
  staffSchema,
  staffToForm,
  type StaffFormValues,
} from '../utils/staff-schema';

const NONE = '__none__';
const NONE_LABEL = 'None';
const PHOTO_TYPES = 'image/jpeg,image/png,image/webp';
const MAX_PHOTO_MB = STAFF_PHOTO_MAX_MB;

/** Undefined: unchanged; File: upload it; null: remove the saved picture. */
type PhotoChange = File | null | undefined;

function PhotoPicker({
  name,
  savedUrl,
  change,
  onChange,
}: Readonly<{
  name: string;
  savedUrl: string | null;
  change: PhotoChange;
  onChange: (change: PhotoChange) => void;
}>) {
  const input = useRef<HTMLInputElement>(null);
  const [tooBig, setTooBig] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const { requestCrop, preparing, cropDialog } = usePhotoCropper();
  const preview = useObjectUrl(change ?? null);
  // null means the saved photo was removed; undefined keeps it.
  const saved = savedUrl ? getMediaUrl(savedUrl) : null;
  const shown = change === null ? null : (preview ?? saved);

  /** Size check, then crop to the ID card frame; a cancelled crop keeps the last photo. */
  const pick = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    const big = file.size > MAX_PHOTO_MB * 1024 * 1024;
    setTooBig(big);
    if (big) {
      return;
    }
    const cropped = await requestCrop(file);
    if (cropped) {
      onChange(cropped);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={preparing}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void pick(event.dataTransfer.files[0]);
        }}
        className="group relative h-28 w-28 rounded-full ring-4 ring-[#f3efff] focus-visible:ring-teal-500/40 focus-visible:outline-none"
        aria-label="Choose a profile picture"
      >
        {shown ? (
          <img src={shown} alt="" className="h-28 w-28 rounded-full object-cover" />
        ) : (
          <NameAvatar name={name || 'New staff'} className="h-28 w-28 text-2xl" />
        )}
        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/45 text-white opacity-0 transition-opacity group-hover:opacity-100',
            preparing && 'opacity-100'
          )}
        >
          {preparing ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
          ) : (
            <Camera className="h-6 w-6" aria-hidden />
          )}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        className="hidden"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setCameraOpen(true)}
          disabled={preparing}
        >
          <Camera aria-hidden /> Take photo
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => input.current?.click()}
          disabled={preparing}
        >
          <Upload aria-hidden /> {shown ? 'Change' : 'Upload'}
        </Button>
        {shown && (
          <Button
            type="button"
            variant="destructive"
            onClick={() => onChange(savedUrl ? null : undefined)}
          >
            <Trash2 aria-hidden /> Remove
          </Button>
        )}
      </div>
      <p className={cn('text-3xs', tooBig ? 'text-rose-600' : 'text-slate-500')}>
        {tooBig
          ? `That file is larger than ${MAX_PHOTO_MB} MB.`
          : `JPG, PNG or WebP up to ${MAX_PHOTO_MB} MB. A clear photo of their face.`}
      </p>
      {change !== undefined && (
        <p className="text-3xs font-medium text-violet-700">Saved when you save the form.</p>
      )}
      <PhotoRules className="w-full text-left" />
      <CameraCaptureDialog
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => void pick(file)}
      />
      {cropDialog}
    </div>
  );
}

/** Add or edit an EduCard admin / agent: picture, company details and reporting line. */
export default function StaffEditorPage() {
  const { id } = useParams();
  const { data: staff, isLoading } = useStaffMember(id);

  if (id && (isLoading || !staff)) {
    return <PageSkeleton />;
  }
  // The form starts from the loaded values: selects inside a <form> lose a value set later.
  return <StaffEditor key={staff?.public_id ?? 'new'} staff={staff} />;
}

function StaffEditor({ staff }: Readonly<{ staff?: EducardStaff }>) {
  const id = staff?.public_id;
  const isNew = !staff;
  const navigate = useNavigate();
  const goBack = useGoBack(ROUTES.PLATFORM.STAFF);
  const save = useSaveStaff();
  const savePhoto = useSaveStaffPhoto();
  const resendInvite = useResendStaffInvite();
  const { data: designations } = useMasterRecords(STAFF_DESIGNATION_MASTER, { page_size: 100 });
  const { data: managers } = useStaff({ is_active: 'true', page_size: 100 });
  const [photo, setPhoto] = useState<PhotoChange>(undefined);
  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: staff ? staffToForm(staff) : EMPTY_STAFF,
  });
  const { register, control, handleSubmit, setError, watch, formState } = form;
  const { errors } = formState;

  const saving = save.isPending || savePhoto.isPending;
  const [firstName, lastName] = watch(['first_name', 'last_name']);
  const displayName = `${firstName} ${lastName}`.trim();

  // Choosing Engineer / Agent fills in that designation, unless one is already picked.
  const role = watch('role');
  const lastRole = useRef(role);
  useEffect(() => {
    if (role === lastRole.current) {
      return;
    }
    lastRole.current = role;
    if (form.getValues('designation')) {
      return;
    }
    const match = designationForRole(role, designations?.data ?? []);
    if (match) {
      form.setValue('designation', match, { shouldDirty: true });
    }
  }, [role, designations, form]);

  const onSubmit = handleSubmit((values) => {
    save.mutate(
      { id, payload: formToPayload(values) },
      {
        onSuccess: (response) => {
          const savedId = response.data.public_id;
          const done = () => {
            setPhoto(undefined);
            // A new member lands back on the staff list, where they now appear.
            if (isNew) {
              navigate(ROUTES.PLATFORM.STAFF, { replace: true });
            }
          };
          if (photo === undefined) {
            done();
            return;
          }
          savePhoto.mutate(
            // The picture was cropped here, so the server keeps all of it.
            { id: savedId, photo, crop: photo ? FULL_PHOTO_CROP : undefined },
            {
              onSuccess: done,
              // The member is saved; open their page so the picture can be tried again.
              onError: (error) => {
                const message = getFieldErrors(error).photo;
                if (message) {
                  setError('root', { message: String(message) });
                }
                if (isNew) {
                  navigate(generatePath(ROUTES.PLATFORM.STAFF_MEMBER, { id: savedId }), {
                    replace: true,
                  });
                }
              },
            }
          );
        },
        onError: (error) => {
          // Put backend field errors (e.g. email already used) under the field.
          Object.entries(getFieldErrors(error)).forEach(([name, message]) =>
            setError(name as keyof StaffFormValues, { message: String(message) })
          );
        },
      }
    );
  });

  const selectField = (
    name: 'gender' | 'role' | 'designation' | 'supervisor',
    label: string,
    options: { value: string; label: string }[],
    allowNone = false
  ) => (
    <Field label={label} error={errors[name]?.message}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          // Searchable: designations and supervisors grow with the company.
          <ConsoleSearchSelect
            options={allowNone ? [{ value: NONE, label: NONE_LABEL }, ...options] : options}
            value={field.value || (allowNone ? NONE : '')}
            onValueChange={(value) => field.onChange(value === NONE ? '' : value)}
            placeholder={`Select ${label.toLowerCase()}`}
            aria-label={label}
          />
        )}
      />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 pb-24">
      <BackLink to={ROUTES.PLATFORM.STAFF} trail={['EduCard Staff', staff?.full_name ?? 'New']} />
      <ConsoleHeader
        title={isNew ? 'Add staff member' : staff?.full_name || 'Edit staff member'}
        icon={UserCog}
        description={
          isNew
            ? 'They get an email with their username and a link to set their own password.'
            : `${staff?.role_label} · Employee code ${staff?.profile?.employee_code ?? '—'}`
        }
      >
        {staff && <StaffStatusPill staff={staff} inviteLabel="Waiting to set password" />}
        {staff?.invite_pending && staff.is_active && (
          <Button
            type="button"
            variant="outline"
            disabled={resendInvite.isPending}
            onClick={() => resendInvite.mutate(staff.public_id)}
          >
            {resendInvite.isPending ? <Loader2 className="animate-spin" /> : <Mail aria-hidden />}
            Resend invite
          </Button>
        )}
      </ConsoleHeader>

      {errors.root?.message && (
        <p className="text-2xs rounded-[6px] border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
          {errors.root.message}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <SectionCard title="Profile picture" icon={Camera} tone="teal">
            <PhotoPicker
              name={displayName}
              savedUrl={staff?.photo_url ?? null}
              change={photo}
              onChange={setPhoto}
            />
          </SectionCard>
          <SectionCard title="Sign-in" icon={BadgeCheck} tone="emerald">
            {staff ? (
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Username</dt>
                  <dd className="font-mono font-medium text-slate-900">{staff.username}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Password</dt>
                  <dd className="font-medium text-slate-900">
                    {staff.invite_pending ? 'Not set yet' : 'Set'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Schools</dt>
                  <dd className="font-medium text-slate-900">
                    {staff.assigned_organization_count}
                  </dd>
                </div>
                {staff.invite_pending && (
                  <InfoNote>
                    The set-password link is valid for 72 hours. Use Resend invite if it expired.
                  </InfoNote>
                )}
              </dl>
            ) : (
              <InfoNote>
                After you save, we email a username and a set-password link (valid for 72 hours) to
                the address below, the same way new teachers are invited.
              </InfoNote>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <SectionCard title="Personal details" icon={UserRound}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="First name"
                required
                htmlFor="staff-first-name"
                error={errors.first_name?.message}
              >
                <Input id="staff-first-name" {...register('first_name')} />
              </Field>
              <Field
                label="Last name"
                required
                htmlFor="staff-last-name"
                error={errors.last_name?.message}
              >
                <Input id="staff-last-name" {...register('last_name')} />
              </Field>
              <Field
                label="Email (login)"
                required
                htmlFor="staff-email"
                error={errors.email?.message}
                hint={isNew ? 'The welcome email goes here.' : undefined}
              >
                <Input id="staff-email" type="email" {...register('email')} />
              </Field>
              <Field label="Phone" htmlFor="staff-phone" error={errors.phone?.message}>
                <Input id="staff-phone" inputMode="numeric" maxLength={10} {...register('phone')} />
              </Field>
              {selectField('gender', 'Gender', [...GENDER_OPTIONS], true)}
              <Field label="Joining date" htmlFor="staff-joining">
                <Input id="staff-joining" type="date" {...register('joining_date')} />
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="Role & employment" icon={IdCard} tone="blue">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Employee code"
                htmlFor="staff-code"
                error={errors.employee_code?.message}
                hint={isNew ? 'Leave blank to use the next code (EC00001…).' : undefined}
              >
                <Input
                  id="staff-code"
                  className="font-mono uppercase"
                  placeholder={isNew ? 'Auto' : ''}
                  maxLength={20}
                  {...register('employee_code')}
                />
              </Field>
              {selectField('role', 'Role', [...EDUCARD_ROLE_OPTIONS])}
              {selectField(
                'designation',
                'Designation',
                designationOptions(designations?.data ?? []),
                true
              )}
              {selectField(
                'supervisor',
                'Supervisor',
                supervisorOptions(managers?.data ?? [], id),
                true
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Territories"
            description="The supervisor also sees this person's schools, like in a school's hierarchy."
            icon={MapPin}
            tone="amber"
          >
            <Controller
              control={control}
              name="territories"
              render={({ field }) => (
                <TerritoryMultiSelect value={field.value} onChange={field.onChange} />
              )}
            />
            {errors.territories?.message && (
              <p className="text-3xs text-rose-600">{errors.territories.message}</p>
            )}
          </SectionCard>

          <SectionCard title="Notes" icon={NotebookPen} tone="slate">
            <Textarea id="staff-notes" rows={3} {...register('notes')} />
          </SectionCard>
        </div>
      </div>

      <StickyActionBar
        onCancel={goBack}
        saving={saving}
        submitLabel={isNew ? 'Add & send invite' : 'Save changes'}
      />
    </form>
  );
}
