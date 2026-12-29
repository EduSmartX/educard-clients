import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Download, IdCard, Package, Send, Users } from 'lucide-react';
import { API_ENDPOINTS, type PlatformOrderLine } from '@educard/shared';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { downloadFile } from '../../api';
import { ConsoleButton as Button, PillBadge, TONE_TILES } from '../console';
import { formatCurrency } from '../../utils/platform-format';

interface OrderLineCardProps {
  orderId: string;
  line: PlatformOrderLine;
  canAct: boolean;
  proofOpen: boolean;
  onSendProof: (item: number) => void;
}

/** One line of an order: product (with the school's own picture and choices), class,
 * audience, and the ID card proof state. */
export function OrderLineCard({
  orderId,
  line,
  canAct,
  proofOpen,
  onSendProof,
}: Readonly<OrderLineCardProps>) {
  const navigate = useNavigate();
  const [showStudents, setShowStudents] = useState(false);
  const card = line.card;
  const schoolImage = getMediaUrl(line.school_image?.url);
  const linePath = generatePath(ROUTES.PLATFORM.ORDER_LINE, {
    id: orderId,
    itemId: String(line.id),
  });

  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-4 transition-colors hover:border-violet-200">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {schoolImage ? (
            <a
              href={schoolImage}
              target="_blank"
              rel="noopener noreferrer"
              title={`${line.school_image?.label} (opens full size)`}
              className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-[8px] border border-slate-200 bg-white"
            >
              <img
                src={schoolImage}
                alt={`${line.school_image?.label}: ${line.product_name}`}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </a>
          ) : (
            <span
              className={cn(
                'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[8px]',
                line.is_card ? TONE_TILES.violet : TONE_TILES.teal
              )}
            >
              {line.is_card ? (
                <IdCard className="h-4 w-4" aria-hidden />
              ) : (
                <Package className="h-4 w-4" aria-hidden />
              )}
            </span>
          )}
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">{line.product_name}</p>
              <span className="text-xs text-slate-500">× {line.quantity}</span>
            </div>
            <p className="text-xs text-slate-600">
              {[line.class_name, line.class_teacher && `Class teacher: ${line.class_teacher}`]
                .filter(Boolean)
                .join(' · ') || 'No class'}
            </p>
            <p className="text-3xs text-slate-500">
              {[line.audience, line.design && `Design: ${line.design}`, line.book_set]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {line.school_image && (
              <p className="text-3xs font-medium text-teal-700">{line.school_image.label}</p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-slate-900">{formatCurrency(line.line_total)}</p>
          <p className="text-3xs text-slate-500">{formatCurrency(line.unit_price)} each</p>
        </div>
      </div>

      {line.school_details.length > 0 && (
        <dl className="mt-3 grid gap-x-4 gap-y-1 rounded-[8px] bg-slate-50 p-3 text-xs sm:grid-cols-2">
          {line.school_details.map((detail) => (
            <div key={`${detail.label}-${detail.value}`} className="flex gap-1.5">
              <dt className="text-slate-500">{detail.label}:</dt>
              <dd className="font-medium break-words text-slate-800">{detail.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {card && (
        <div className="mt-3 flex flex-col gap-3 rounded-[8px] border border-[#ece6ff] bg-[linear-gradient(90deg,#f8f6ff,#f3fcfa)] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <PillBadge label={card.proof_label} style={card.proof_style} />
            {card.proof_version && <span className="text-slate-500">v{card.proof_version}</span>}
            {card.counts && (
              <span className="text-slate-600">
                {card.counts.students} students
                {card.counts.attention > 0 && (
                  <span className="font-medium text-amber-700">
                    {' '}
                    · {card.counts.attention} need attention
                  </span>
                )}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {canAct && proofOpen && card.proof_version === null && (
              <Button variant="outline" onClick={() => onSendProof(line.id)}>
                <Send aria-hidden /> Send proof
              </Button>
            )}
            <Button onClick={() => navigate(`${linePath}?step=${card.next_step}`)}>
              Open cards <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1">
        {line.students.length > 0 && (
          <Button variant="ghost" onClick={() => setShowStudents((open) => !open)}>
            <Users aria-hidden /> {line.students.length} students
            <ChevronDown
              className={cn('transition-transform', showStudents && 'rotate-180')}
              aria-hidden
            />
          </Button>
        )}
        {line.has_packing_list && (
          <Button
            variant="ghost"
            onClick={() =>
              downloadFile(
                API_ENDPOINTS.PLATFORM.STORE.LINE_PACKING_LIST(orderId, line.id),
                `line-${line.id}-packing.csv`
              )
            }
          >
            <Download aria-hidden /> Packing list
          </Button>
        )}
      </div>
      {showStudents && (
        <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
          {line.students.map((student) => (
            <li
              key={`${student.roll_number}-${student.name}`}
              className="flex justify-between gap-2 rounded-[6px] bg-slate-50 px-2 py-1"
            >
              <span>
                <span className="text-slate-400">{student.roll_number}</span> {student.name}
              </span>
              {student.extra && <span className="text-3xs text-slate-500">{student.extra}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
