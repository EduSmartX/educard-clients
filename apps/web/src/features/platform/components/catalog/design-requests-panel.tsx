/**
 * Schools' own ID card artwork waiting on EduCard: open requests first (filter by stage
 * or search by school / design), each with its progress. A card opens the request.
 */
import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import {
  DESIGN_REQUEST_CONSOLE_LABELS,
  DESIGN_REQUEST_STAGE_TONE,
  formatDate,
} from '@educard/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { DesignRequestProgress } from '@/features/store/components/design-request-progress';
import {
  EmptyState,
  FilterSelect,
  ListCard,
  LoadError,
  SearchField,
  StatusPill,
  ToneBadge,
  type Tone,
} from '../console';
import { useDesignRequests } from '../../hooks';

const CARD_TILE =
  'group overflow-hidden rounded-[9px] border border-slate-200 bg-white text-left shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition-all hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-[0_8px_20px_-10px_rgba(109,40,217,0.35)] focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none';

/** Stage tones in the console's palette. */
export const STAGE_CONSOLE_TONE: Record<string, Tone> = {
  neutral: 'slate',
  info: 'blue',
  warning: 'amber',
  success: 'emerald',
  danger: 'rose',
};

export function stageTone(stage: string): Tone {
  return STAGE_CONSOLE_TONE[DESIGN_REQUEST_STAGE_TONE[stage] ?? 'neutral'];
}

const OPEN = 'open';
const STAGE_OPTIONS = [
  { value: OPEN, label: 'Open (not ready)' },
  ...Object.entries(DESIGN_REQUEST_CONSOLE_LABELS).map(([value, label]) => ({ value, label })),
];

export function DesignRequestsPanel() {
  const navigate = useNavigate();
  const [stage, setStage] = useState(OPEN);
  const [search, setSearch] = useState('');
  const {
    data: requests,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useDesignRequests({ stage: stage || undefined, search: search || undefined });

  return (
    <ListCard
      toolbar={
        <>
          <SearchField
            placeholder="Search school or design"
            value={search}
            onSearch={setSearch}
            className="sm:w-72"
          />
          <FilterSelect
            allLabel="All stages"
            options={STAGE_OPTIONS}
            value={stage}
            onChange={setStage}
          />
        </>
      }
    >
      {isLoading && <Skeleton className="h-60 rounded-[9px]" />}
      {isError && !requests && (
        <LoadError what="design requests" onRetry={() => refetch()} retrying={isFetching} />
      )}
      {!isLoading && !isError && !requests?.length && (
        <EmptyState
          icon={Upload}
          title="No school uploads here"
          description="Schools' own ID card artwork shows here when they send it."
        />
      )}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {requests?.map((request) => (
          <button
            key={request.public_id}
            type="button"
            onClick={() =>
              navigate(generatePath(ROUTES.PLATFORM.DESIGN_REQUEST, { id: request.public_id }))
            }
            className={CARD_TILE}
          >
            <div className="grid grid-cols-2 gap-2 border-b border-slate-100 bg-gradient-to-br from-[#f8f7ff] to-teal-50/50 p-3">
              {[request.front_image_url, request.back_image_url].filter(Boolean).map((url) => (
                <img
                  key={url}
                  src={getMediaUrl(url)}
                  alt=""
                  className="max-h-28 w-full rounded object-contain"
                  loading="lazy"
                />
              ))}
            </div>
            <div className="space-y-2 px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{request.name}</p>
                  <p className="text-3xs truncate text-slate-500">{request.organization.name}</p>
                </div>
                <StatusPill tone={stageTone(request.stage)}>
                  {DESIGN_REQUEST_CONSOLE_LABELS[request.stage] ?? request.stage_label}
                </StatusPill>
              </div>
              <DesignRequestProgress
                steps={request.steps}
                stage={request.stage}
                audience="console"
                showLabels={false}
              />
              <div className="flex flex-wrap gap-1">
                <ToneBadge tone="blue">{request.scope_label}</ToneBadge>
                {request.product_name && <ToneBadge tone="teal">{request.product_name}</ToneBadge>}
                {request.has_notes && <ToneBadge tone="violet">Has notes</ToneBadge>}
                <ToneBadge tone="slate">{formatDate(request.stage_changed_at)}</ToneBadge>
              </div>
            </div>
          </button>
        ))}
      </div>
    </ListCard>
  );
}
