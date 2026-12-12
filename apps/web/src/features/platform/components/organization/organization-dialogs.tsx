import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Loader2, MapPin, School, UserCheck, UserCog, type LucideIcon } from 'lucide-react';
import type { EducardStaff, PlatformStaffBrief } from '@educard/shared';
import {
  ConsoleButton as Button,
  ConsoleSearchSelect,
  CONSOLE_HERO_TILE,
  OptionAvatar,
  TONE_TILES,
  ToneBadge,
  type ConsoleSearchOption,
  type Tone,
} from '../console';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ReasonDialog, TerritorySelect } from '../common';
import {
  useActiveAgents,
  useApproveOrganization,
  useAssignAgent,
  useRejectOrganization,
} from '../../hooks';
import { countOf } from '../../utils/platform-format';

/* ------------------------------ Approve / reject ----------------------------- */

export type OrganizationDecision = 'approve' | 'reject';

interface DecisionDialogProps {
  /** The school being decided on; null keeps the dialog closed. */
  organization: { public_id: string; name: string } | null;
  decision: OrganizationDecision;
  onClose: () => void;
}

/** Approve (optional note) or reject (reason required) a school registration. */
export function OrganizationDecisionDialog({
  organization,
  decision,
  onClose,
}: Readonly<DecisionDialogProps>) {
  const approve = useApproveOrganization();
  const reject = useRejectOrganization();
  const isApprove = decision === 'approve';
  const name = organization?.name ?? '';

  return (
    <ReasonDialog
      open={organization !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isApprove ? `Approve ${name}?` : `Reject ${name}?`}
      description={
        isApprove
          ? 'The school can log in and start using EduCard. Its admin is emailed.'
          : 'The school cannot log in. Its admin is emailed with your reason.'
      }
      confirmLabel={isApprove ? 'Approve' : 'Reject'}
      confirmVariant={isApprove ? 'success' : 'destructive'}
      reasonLabel={isApprove ? 'Note' : 'Reason for rejection'}
      placeholder={
        isApprove
          ? 'Verified documents over a call with the principal'
          : 'What the school needs to fix before registering again'
      }
      required={!isApprove}
      isPending={approve.isPending || reject.isPending}
      onConfirm={(reason) => {
        if (!organization) {
          return;
        }
        (isApprove ? approve : reject).mutate(
          { id: organization.public_id, reason },
          { onSuccess: onClose }
        );
      }}
    />
  );
}

/* ----------------------------- Agent & territory ----------------------------- */

interface AssignAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  organizationName: string;
  current: PlatformStaffBrief | null;
  /** Current territory public id ('' for none). */
  currentTerritory: string;
}

/** Whether the agent covers the school's territory (agents can cover several). */
const coversTerritory = (person: EducardStaff, schoolTerritory: string) =>
  !!schoolTerritory &&
  (person.profile?.territories ?? []).some((item) => item.public_id === schoolTerritory);

const PANEL_TONES: Record<'teal' | 'violet', string> = {
  teal: 'border-teal-100 bg-[linear-gradient(180deg,#f3fcfa_0,#ffffff_100%)]',
  violet: 'border-[#e9ddff] bg-[linear-gradient(180deg,#faf8ff_0,#ffffff_100%)]',
};

/** A tinted block with an icon tile: one per thing being set. */
function Panel({
  tone,
  icon: Icon,
  title,
  hint,
  children,
}: Readonly<{
  tone: 'teal' | 'violet';
  icon: LucideIcon;
  title: string;
  hint: string;
  children: ReactNode;
}>) {
  return (
    <section className={cn('rounded-[9px] border p-3.5', PANEL_TONES[tone])}>
      <div className="mb-2.5 flex items-center gap-2.5">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]',
            TONE_TILES[tone]
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-slate-900">{title}</h3>
          <p className="text-3xs text-slate-500">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** Set the school's territory and the EduCard agent responsible for it. */
export function AssignAgentDialog({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  current,
  currentTerritory,
}: Readonly<AssignAgentDialogProps>) {
  const [agent, setAgent] = useState(current?.public_id ?? '');
  const [territory, setTerritory] = useState(currentTerritory);
  const { data: agents, isLoading } = useActiveAgents(open);
  const assign = useAssignAgent();

  useEffect(() => {
    if (open) {
      setAgent(current?.public_id ?? '');
      setTerritory(currentTerritory);
    }
  }, [open, current, currentTerritory]);

  // Agents covering this school's territory come first, under their own heading.
  const options = useMemo<ConsoleSearchOption[]>(() => {
    const staff = [...(agents?.data ?? [])].sort(
      (a, b) => Number(coversTerritory(b, territory)) - Number(coversTerritory(a, territory))
    );
    return staff.map((person) => {
      const match = coversTerritory(person, territory);
      const territories = person.profile?.territories.map((item) => item.name) ?? [];
      let group: string | undefined;
      if (territory) {
        group = match ? 'In this territory' : 'Other agents';
      }
      return {
        value: person.public_id,
        label: person.full_name,
        description: [
          person.profile?.employee_code,
          territories.join(', '),
          countOf(person.assigned_organization_count, 'school'),
        ]
          .filter(Boolean)
          .join(' · '),
        keywords: [person.email, ...territories],
        leading: <OptionAvatar name={person.full_name} tone={match ? 'emerald' : 'violet'} />,
        badge:
          person.public_id === current?.public_id
            ? { label: 'Current', tone: 'violet' }
            : undefined,
        group,
      };
    });
  }, [agents, territory, current]);

  const chosen = agents?.data.find((person) => person.public_id === agent);
  let fit: { tone: Tone; label: string } | null = null;
  if (chosen && territory) {
    fit = coversTerritory(chosen, territory)
      ? { tone: 'emerald', label: 'Covers this territory' }
      : { tone: 'amber', label: 'Works outside this territory' };
  }

  const save = (value: string | null) =>
    assign.mutate(
      { id: organizationId, agent: value, territory: territory || null },
      { onSuccess: () => onOpenChange(false) }
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg sm:p-0">
        <DialogHeader className="space-y-0 border-b border-slate-100 bg-[linear-gradient(120deg,#f0fdfa_0%,#f5f3ff_100%)] px-5 pt-5 pr-12 pb-4">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]',
                CONSOLE_HERO_TILE
              )}
            >
              <UserCog className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-sm font-semibold">Agent & territory</DialogTitle>
              <DialogDescription className="text-2xs leading-4">
                The agent looks after complaints, shipments and enrollments for this school.
              </DialogDescription>
              <ToneBadge tone="teal" icon={<School className="h-3 w-3" aria-hidden />}>
                {organizationName}
              </ToneBadge>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 px-5 py-4">
          <Panel
            tone="teal"
            icon={MapPin}
            title="Territory"
            hint="District or mandal the school sits in"
          >
            <TerritorySelect value={territory} onChange={setTerritory} />
          </Panel>

          <Panel
            tone="violet"
            icon={UserCheck}
            title="EduCard agent"
            hint={
              territory
                ? 'Agents covering this territory are listed first'
                : 'Pick a territory to see the agents who cover it first'
            }
          >
            <ConsoleSearchSelect
              aria-label="EduCard agent"
              options={options}
              value={agent}
              onValueChange={setAgent}
              placeholder={isLoading ? 'Loading agents…' : 'Choose an agent'}
              searchPlaceholder="Search by name, code, email or territory"
              emptyText="No active agents. Add one under EduCard Staff."
              icon={<UserCheck className="h-3.5 w-3.5" aria-hidden />}
            />
            {fit && (
              <div className="mt-2">
                <ToneBadge tone={fit.tone}>{fit.label}</ToneBadge>
              </div>
            )}
          </Panel>
        </div>

        <DialogFooter className="gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:justify-between">
          {current ? (
            <Button variant="destructive" onClick={() => save(null)} disabled={assign.isPending}>
              Remove agent
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={() => save(agent || null)} disabled={assign.isPending}>
              {assign.isPending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
