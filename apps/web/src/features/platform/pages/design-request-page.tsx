/**
 * One school's own ID card artwork in the console: progress and EduCard's next step
 * (accept, reject, start design, send sample cards to the school), the design editor
 * for placing student details, the sample cards, the school's notes and the history.
 */
import { useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import {
  ClipboardList,
  Download,
  History,
  IdCard,
  Image as ImageIcon,
  PenTool,
  Upload,
} from 'lucide-react';
import {
  DESIGN_REQUEST_CONSOLE_LABELS,
  DESIGN_REQUEST_EDUCARD_ACTION,
  DESIGN_REQUEST_EDUCARD_ACTION_LABELS,
  isRefusedRequestError,
  type DesignRequestEducardAction,
} from '@educard/shared';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { getMediaUrl } from '@/lib/utils/media-utils';
import {
  DesignNotes,
  DesignRequestHistory,
  DesignRequestSamples,
} from '@/features/store/components/design-request-parts';
import { DesignRequestProgress } from '@/features/store/components/design-request-progress';
import { ReasonDialog } from '../components/common';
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
} from '../components/console';
import { stageTone } from '../components/catalog/design-requests-panel';
import { useDesignRequest, useMoveDesignRequest } from '../hooks';
import { formatDateTime } from '../utils/platform-format';

const ADMIN_UPLOADS = `${ROUTES.PLATFORM.CATALOG}?tab=uploads`;

/** How each move is confirmed: a note dialog (required or optional) or straight away. */
const NOTE_PROMPTS: Partial<
  Record<
    DesignRequestEducardAction,
    { title: string; description: string; required: boolean; placeholder: string }
  >
> = {
  reject: {
    title: 'Reject this artwork?',
    description: 'The school is told why and can edit the request with new artwork.',
    required: true,
    placeholder: 'e.g. The image is too small to print sharply. Please send 1012 × 638 px.',
  },
  send_for_review: {
    title: 'Send sample cards to the school?',
    description: 'The school gets an email and SMS to approve the sample cards or ask for changes.',
    required: false,
    placeholder: 'e.g. We moved the photo left to fit your logo.',
  },
};

export default function DesignRequestPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // Agents follow their schools' requests read-only; the catalog and editor are admin-only.
  const { isEducardAdmin } = useRole();
  const uploadsPath = isEducardAdmin ? ADMIN_UPLOADS : ROUTES.PLATFORM.DESIGN_REQUESTS;
  const { data: request, isLoading, isError, error, refetch, isFetching } = useDesignRequest(id);
  const editorDesign = isEducardAdmin ? request?.design : null;
  const move = useMoveDesignRequest();
  const [prompting, setPrompting] = useState<DesignRequestEducardAction | null>(null);

  if (isLoading) {
    return <PageSkeleton />;
  }
  // Only a refused or unknown request is "not found"; any other failure offers a retry.
  if (isError && !request && !isRefusedRequestError(error)) {
    return (
      <div className="space-y-4">
        <BackLink to={uploadsPath} trail={['School uploads']} />
        <LoadError what="this design request" onRetry={() => refetch()} retrying={isFetching} />
      </div>
    );
  }
  if (!request) {
    return (
      <EmptyState
        icon={Upload}
        title="Design request not found"
        action={<Button onClick={() => navigate(uploadsPath)}>Back to school uploads</Button>}
      />
    );
  }

  const run = (action: DesignRequestEducardAction, note = '') =>
    move.mutate({ id: request.public_id, action, note }, { onSuccess: () => setPrompting(null) });
  const startMove = (action: DesignRequestEducardAction) =>
    NOTE_PROMPTS[action] ? setPrompting(action) : run(action);
  const prompt = prompting ? NOTE_PROMPTS[prompting] : undefined;
  const sentBy = request.submitted_by_name ? `by ${request.submitted_by_name}` : '';
  const actions = request.educard_actions as DesignRequestEducardAction[];
  const sendBlocked =
    actions.includes(DESIGN_REQUEST_EDUCARD_ACTION.SEND_FOR_REVIEW) && !request.design?.is_placed;

  return (
    <div className="space-y-4">
      <BackLink
        to={uploadsPath}
        trail={['School uploads', request.organization.name, request.name]}
      />
      <ConsoleHeader
        title={request.name}
        icon={IdCard}
        description={[
          request.organization.name,
          request.scope_label,
          ['sent', formatDateTime(request.submitted_at), sentBy].filter(Boolean).join(' '),
        ].join(' · ')}
      >
        <StatusPill tone={stageTone(request.stage)}>
          {DESIGN_REQUEST_CONSOLE_LABELS[request.stage] ?? request.stage_label}
        </StatusPill>
      </ConsoleHeader>

      <SectionCard title="Progress" icon={ClipboardList} tone="teal">
        <DesignRequestProgress steps={request.steps} stage={request.stage} audience="console" />
        {request.latest_note && (
          <p className="text-2xs mt-3 rounded-md bg-slate-50 px-3 py-2 whitespace-pre-line text-slate-700">
            <span className="font-semibold">{request.latest_note.action_label}:</span>{' '}
            {request.latest_note.note}
          </p>
        )}
        {(actions.length > 0 || editorDesign) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            {actions.map((action) => (
              <Button
                key={action}
                variant={
                  action === DESIGN_REQUEST_EDUCARD_ACTION.REJECT ? 'destructive' : 'default'
                }
                disabled={
                  move.isPending ||
                  (action === DESIGN_REQUEST_EDUCARD_ACTION.SEND_FOR_REVIEW && sendBlocked)
                }
                onClick={() => startMove(action)}
              >
                {DESIGN_REQUEST_EDUCARD_ACTION_LABELS[action] ?? action}
              </Button>
            ))}
            {editorDesign && (
              <Button variant="outline" asChild>
                <Link to={generatePath(ROUTES.PLATFORM.DESIGN, { id: editorDesign.public_id })}>
                  <PenTool aria-hidden /> Open design editor
                </Link>
              </Button>
            )}
          </div>
        )}
        {sendBlocked && (
          <InfoNote className="mt-3">
            Place the student details on the design in the design editor, then send the sample cards
            to the school.
          </InfoNote>
        )}
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          {request.samples.length > 0 && (
            <SectionCard
              title="Sample cards"
              description="Rendered with the school's own students, as the school sees them."
              icon={IdCard}
              tone="violet"
            >
              <DesignRequestSamples request={request} />
            </SectionCard>
          )}
          <SectionCard title="School's artwork" icon={ImageIcon} tone="blue">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Front', url: request.front_image_url },
                { label: 'Back', url: request.back_image_url },
              ].map((side) => (
                <figure key={side.label} className="space-y-1.5">
                  <img
                    src={getMediaUrl(side.url)}
                    alt={`${request.name} ${side.label.toLowerCase()}`}
                    className="max-h-56 w-full rounded border border-slate-100 object-contain"
                  />
                  <figcaption className="text-2xs flex items-center justify-between text-slate-500">
                    {side.label}
                    <a
                      href={getMediaUrl(side.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-violet-700 hover:underline"
                    >
                      <Download className="h-3 w-3" aria-hidden /> Full size
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
          </SectionCard>
          <DesignNotes notes={request.notes} />
          <SectionCard title="Details" icon={ClipboardList} tone="slate">
            <DetailList
              items={[
                { label: 'School', value: request.organization.name },
                { label: 'Classes', value: request.scope_label },
                { label: 'Product', value: request.product_name || 'Any ID card product' },
                { label: 'Design', value: request.design?.name ?? 'Not started' },
                { label: 'Stage since', value: formatDateTime(request.stage_changed_at) },
              ]}
            />
          </SectionCard>
        </div>
        <SectionCard title="History" icon={History} tone="slate" className="lg:self-start">
          <DesignRequestHistory history={request.history} />
        </SectionCard>
      </div>

      {prompt && prompting && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setPrompting(null)}
          title={prompt.title}
          description={prompt.description}
          confirmLabel={DESIGN_REQUEST_EDUCARD_ACTION_LABELS[prompting]}
          confirmVariant={
            prompting === DESIGN_REQUEST_EDUCARD_ACTION.REJECT ? 'destructive' : 'default'
          }
          reasonLabel={prompt.required ? 'Reason for the school' : 'Note for the school'}
          placeholder={prompt.placeholder}
          required={prompt.required}
          isPending={move.isPending}
          onConfirm={(note) => run(prompting, note)}
        />
      )}
    </div>
  );
}
