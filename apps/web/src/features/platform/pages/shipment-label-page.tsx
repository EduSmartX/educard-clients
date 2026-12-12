import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Truck } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { EmptyState } from '../components/common';
import { ConsoleButton as Button, ConsoleHeader } from '../components/console';
import { useShipmentLabel } from '../hooks';
import { formatDate, qrSvgDataUri } from '../utils/platform-format';

/** A printable parcel label: QR, school address and what is inside. */
export default function ShipmentLabelPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: label, isLoading } = useShipmentLabel(id);
  const goBack = () =>
    location.key === 'default' ? navigate(ROUTES.PLATFORM.ORDERS) : navigate(-1);

  if (isLoading) {
    return <Skeleton className="mx-auto h-[520px] max-w-xl rounded-2xl" />;
  }
  if (!label) {
    return <EmptyState icon={Truck} title="Shipment not found" />;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-4 print:hidden">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Orders / {label.order_number} /{' '}
          {label.shipment_number}
        </button>
        <ConsoleHeader
          title={`Shipment ${label.shipment_number}`}
          icon={Truck}
          description={`Parcel label for order ${label.order_number} · ${label.organization.name}`}
        >
          <Button onClick={() => window.print()}>
            <Printer aria-hidden /> Print label
          </Button>
        </ConsoleHeader>
      </div>

      <article className="mx-auto max-w-xl rounded-2xl border-2 border-slate-900 bg-white p-6 print:max-w-none print:rounded-none">
        <header className="flex items-start justify-between gap-4 border-b-2 border-dashed pb-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
              EduCard shipment
            </p>
            <p className="font-mono text-2xl font-bold">{label.shipment_number}</p>
            <p className="text-sm text-slate-600">Order {label.order_number}</p>
          </div>
          <img
            src={qrSvgDataUri(label.qr_svg)}
            alt={`Tracking QR for ${label.shipment_number}`}
            className="h-32 w-32"
          />
        </header>
        <section className="border-b-2 border-dashed py-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Deliver to</p>
          <p className="text-lg font-bold">{label.organization.name}</p>
          <p className="text-sm whitespace-pre-line">{label.organization.address}</p>
          {label.organization.phone && <p className="text-sm">Phone: {label.organization.phone}</p>}
        </section>
        <section className="py-4">
          <p className="mb-2 text-xs font-semibold text-slate-500 uppercase">Contents</p>
          <ul className="space-y-2 text-sm">
            {label.items.map((item) => (
              <li key={`${item.product_name}-${item.details.map((d) => d.value).join('-')}`}>
                <span className="font-semibold">
                  {item.quantity} × {item.product_name}
                </span>
                {item.details.length > 0 && (
                  <span className="text-slate-600">
                    {' '}
                    ({item.details.map((detail) => `${detail.label}: ${detail.value}`).join(', ')})
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
        <footer className="border-t pt-3 text-xs text-slate-500">
          {label.carrier_name && `${label.carrier_name} ${label.carrier_reference} · `}
          Packed {formatDate(label.created_at)}
          {label.qr_public ? ' · Scan the QR to track' : ' · Scan the QR and log in to track'}
        </footer>
      </article>
    </div>
  );
}
