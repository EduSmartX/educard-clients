import { generatePath, Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  GraduationCap,
  IndianRupee,
  Mail,
  MapPin,
  MessageSquareWarning,
  Phone,
  School,
  UserRound,
  Users,
} from 'lucide-react';
import {
  getBoardAffiliationLabel,
  getOrganizationTypeLabel,
  type PlatformOrganizationDetail,
} from '@educard/shared';
import { ROUTES } from '@/constants/app-config';
import { NameAvatar } from '../common';
import { DetailList, SectionCard, StatCard, ToneBadge } from '../console';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  formatRelative,
} from '../../utils/platform-format';

function StudentFill({ organization }: Readonly<{ organization: PlatformOrganizationDetail }>) {
  const { students } = organization.overview;
  const percent = students.fill_percent ?? 0;
  return (
    <SectionCard
      title="Enrollment"
      description="Students added in EduCard against the size declared at registration"
      icon={GraduationCap}
      tone="teal"
    >
      <div className="flex items-end justify-between gap-3">
        <p className="text-[1.4375rem] leading-8 font-bold text-slate-900">
          {formatNumber(students.added)}
          <span className="text-xs font-medium text-slate-400">
            {' '}
            / ~{formatNumber(students.expected)} declared
          </span>
        </p>
        {students.fill_percent === null ? (
          <ToneBadge tone="slate">No estimate</ToneBadge>
        ) : (
          <ToneBadge tone="emerald">{percent}% onboarded</ToneBadge>
        )}
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]"
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
      <p className="text-2xs mt-2 text-slate-500">
        {formatNumber(students.with_class)} of {formatNumber(students.added)} students are placed in
        a class
      </p>
    </SectionCard>
  );
}

function ContactLine({ icon: Icon, value }: Readonly<{ icon: typeof Mail; value: string }>) {
  if (!value) {
    return null;
  }
  return (
    <p className="flex items-center gap-2 text-xs text-slate-700">
      <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-slate-50 text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <span className="min-w-0 break-all">{value}</span>
    </p>
  );
}

/** Overview tab of a school: numbers, profile, principal, approval history. */
export function OrganizationOverview({
  organization,
}: Readonly<{ organization: PlatformOrganizationDetail }>) {
  const { overview, principal, address } = organization;
  const approvalItems = organization.approved_at
    ? [
        { label: 'Approved by', value: organization.approved_by_name },
        { label: 'Approved on', value: formatDateTime(organization.approved_at) },
        { label: 'Note', value: organization.approval_reason, wide: true },
      ]
    : [];
  const rejectionItems = organization.rejected_at
    ? [
        { label: 'Rejected by', value: organization.rejected_by_name },
        { label: 'Rejected on', value: formatDateTime(organization.rejected_at) },
        { label: 'Reason', value: organization.rejection_reason, wide: true },
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          tone="violet"
          title="Teachers"
          value={formatNumber(overview.teachers)}
          meta={`${formatNumber(overview.subjects)} subjects`}
        />
        <StatCard
          icon={School}
          tone="blue"
          title="Classes"
          value={formatNumber(overview.classes)}
          meta={`${formatNumber(overview.class_levels)} class levels`}
        />
        <StatCard
          icon={MessageSquareWarning}
          tone="rose"
          title="Open complaints"
          value={formatNumber(overview.feedback.complaints_open)}
          meta={overview.feedback.complaints_open ? 'Waiting for a response' : 'All clear'}
        />
        <StatCard
          icon={IndianRupee}
          tone="amber"
          title="Store spend"
          value={formatCurrency(overview.orders.spend)}
          meta={`${formatNumber(overview.orders.total)} orders · ${formatNumber(overview.orders.open)} open`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <StudentFill organization={organization} />
          <SectionCard title="School profile" icon={Building2} tone="violet">
            <DetailList
              items={[
                { label: 'School ID', value: organization.school_code ?? '' },
                { label: 'Type', value: getOrganizationTypeLabel(organization.organization_type) },
                {
                  label: 'Board',
                  value: organization.board_affiliation
                    ? getBoardAffiliationLabel(organization.board_affiliation)
                    : '',
                },
                { label: 'Email', value: organization.email },
                { label: 'Phone', value: organization.phone },
                { label: 'Website', value: organization.website_url },
                { label: 'Legal entity', value: organization.legal_entity },
                { label: 'Registration no.', value: organization.registration_number },
                { label: 'CIN', value: organization.corporate_identification_number },
                { label: 'GSTIN', value: organization.tax_id },
                { label: 'Territory', value: organization.territory?.name ?? '' },
                { label: 'EduCard agent', value: organization.assigned_agent?.full_name ?? '' },
                { label: 'Subjects taught', value: formatNumber(overview.subjects) },
                { label: 'Class levels', value: formatNumber(overview.class_levels) },
                {
                  label: 'Store orders',
                  value: `${formatNumber(overview.orders.total)} (${formatNumber(overview.orders.open)} open)`,
                },
                { label: 'Last activity', value: formatRelative(overview.last_activity_at) },
                { label: 'Registered', value: formatDateTime(organization.created_at) },
              ]}
            />
          </SectionCard>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <SectionCard title="Principal (point of contact)" icon={UserRound} tone="teal">
            {principal ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <NameAvatar name={principal.full_name} className="h-9 w-9" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {principal.full_name}
                    </p>
                    {principal.designation && (
                      <p className="text-3xs text-slate-500">{principal.designation}</p>
                    )}
                  </div>
                </div>
                <ContactLine icon={Mail} value={principal.email} />
                <ContactLine icon={Phone} value={principal.phone} />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <ToneBadge tone={principal.is_email_verified ? 'emerald' : 'amber'}>
                    Email {principal.is_email_verified ? 'verified' : 'not verified'}
                  </ToneBadge>
                  <ToneBadge tone={principal.is_mobile_verified ? 'emerald' : 'amber'}>
                    Mobile {principal.is_mobile_verified ? 'verified' : 'not verified'}
                  </ToneBadge>
                </div>
                <p className="text-3xs text-slate-500">
                  Last login {formatRelative(principal.last_login)}
                </p>
                <Link
                  to={generatePath(ROUTES.PLATFORM.SCHOOL_ADMIN, { id: principal.public_id })}
                  className="text-2xs inline-flex items-center gap-1 font-medium text-violet-700 hover:underline"
                >
                  View profile and sign-ins
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No administrator linked.</p>
            )}
          </SectionCard>

          <SectionCard title="Location" icon={MapPin} tone="blue">
            {address ? (
              <address className="space-y-0.5 text-xs text-slate-700 not-italic">
                {[address.street_address, address.address_line_2].filter(Boolean).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p>{[address.city, address.state, address.zip_code].filter(Boolean).join(', ')}</p>
                <p>{address.country}</p>
              </address>
            ) : (
              <p className="text-xs text-slate-500">No address on file.</p>
            )}
          </SectionCard>

          {(approvalItems.length > 0 || rejectionItems.length > 0) && (
            <SectionCard title="Approval history" icon={ClipboardCheck} tone="emerald">
              <DetailList items={[...approvalItems, ...rejectionItems]} />
            </SectionCard>
          )}

          <SectionCard title="Academics" icon={BookOpen} tone="amber">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                {
                  label: 'Sections',
                  value: overview.classes,
                  box: 'border-sky-200 from-sky-50 text-sky-700',
                },
                {
                  label: 'Levels',
                  value: overview.class_levels,
                  box: 'border-teal-200 from-teal-50 text-teal-700',
                },
                {
                  label: 'Subjects',
                  value: overview.subjects,
                  box: 'border-violet-200 from-[#f3efff] text-violet-700',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-[7px] border bg-gradient-to-b to-white px-2 py-2 ${item.box}`}
                >
                  <p className="text-base font-bold">{formatNumber(item.value)}</p>
                  <p className="text-3xs font-medium text-slate-500">{item.label}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
