import { useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { Loader2, MapPin, Printer, Truck } from 'lucide-react';
import { shipmentNeedsLocation, type PlatformShipment } from '@educard/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { ROUTES } from '@/constants/app-config';
import {
  ConsoleButton as Button,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
  PillBadge,
} from '../console';
import { useShipmentEvent } from '../../hooks';
import { formatDate, qrSvgDataUri } from '../../utils/platform-format';

/** Stays open while saving, so the save's answer cannot close a dialog opened after it. */
function ShipmentUpdateDialog({
  shipment,
  onClose,
}: Readonly<{ shipment: PlatformShipment | null; onClose: () => void }>) {
  const [status, setStatus] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  // null until the operator picks a date: the field shows the parcel's latest date, and
  // only a date they changed is sent, so an untouched dialog never puts back an older one.
  const [pickedExpected, setPickedExpected] = useState<string | null>(null);
  const latestExpected = shipment?.expected_delivery_date ?? '';
  const expected = pickedExpected ?? latestExpected;
  const expectedChanged = Boolean(expected) && expected !== latestExpected;
  const update = useShipmentEvent();
  const needsLocation = shipmentNeedsLocation(status, shipment?.status ?? '');

  const reset = () => {
    setStatus('');
    setLocation('');
    setNote('');
    setPickedExpected(null);
  };

  return (
    <Dialog
      open={!!shipment}
      onOpenChange={(open) => {
        if (!open && !update.isPending) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Update {shipment?.shipment_number}</DialogTitle>
          <DialogDescription className="text-xs">
            The school sees each update on its tracking page.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a new location or the next status" />
              </SelectTrigger>
              <SelectContent>
                {shipment?.next_statuses.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shipment-location">Current location{needsLocation && ' *'}</Label>
            <Input
              id="shipment-location"
              value={location}
              required={needsLocation}
              onChange={(event) => setLocation(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shipment-expected">Expected delivery</Label>
            <Input
              id="shipment-expected"
              type="date"
              value={expected}
              onChange={(event) => setPickedExpected(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shipment-note">Note</Label>
            <Input
              id="shipment-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!status || (needsLocation && !location.trim()) || update.isPending}
            onClick={() =>
              shipment &&
              update.mutate(
                {
                  id: shipment.public_id,
                  payload: {
                    status,
                    location: location.trim(),
                    note: note.trim(),
                    ...(expectedChanged ? { expected_delivery_date: expected } : {}),
                  },
                },
                {
                  onSuccess: () => {
                    reset();
                    onClose();
                  },
                }
              )
            }
          >
            {update.isPending && <Loader2 className="animate-spin" />}
            Save update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The order's parcels with their QR codes, labels and status updates. */
export function ShipmentsPanel({
  shipments,
  canAct,
}: Readonly<{ shipments: PlatformShipment[]; canAct: boolean }>) {
  const navigate = useNavigate();
  const [updating, setUpdating] = useState<PlatformShipment | null>(null);

  if (!shipments.length) {
    return <p className="text-xs text-slate-500">No shipments yet.</p>;
  }

  return (
    <div className="space-y-3">
      {shipments.map((shipment) => (
        <div
          key={shipment.public_id}
          className="flex flex-wrap items-center gap-4 rounded-[10px] border border-slate-200 p-3 transition-colors hover:border-sky-200"
        >
          <img
            src={qrSvgDataUri(shipment.qr_svg)}
            alt={`QR code for ${shipment.shipment_number}`}
            className="h-20 w-20 rounded-[8px] border border-slate-100 bg-white p-1"
          />
          <div className="min-w-0 flex-1 space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-slate-900">
                {shipment.shipment_number}
              </span>
              <PillBadge label={shipment.status_label} style={shipment.pill} />
            </div>
            <p className="text-slate-600">
              {shipment.units} item{shipment.units === 1 ? '' : 's'}
              {shipment.carrier_name ? ` · ${shipment.carrier_name}` : ''}
              {shipment.carrier_reference ? ` (${shipment.carrier_reference})` : ''}
            </p>
            {shipment.current_location && (
              <p className="flex items-center gap-1 text-slate-500">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> {shipment.current_location}
              </p>
            )}
            <p className="text-3xs text-slate-500">
              {shipment.delivered_at
                ? `Delivered ${formatDate(shipment.delivered_at)}`
                : `Expected ${formatDate(shipment.expected_delivery_date) || 'date to be confirmed'}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                navigate(generatePath(ROUTES.PLATFORM.SHIPMENT_LABEL, { id: shipment.public_id }))
              }
            >
              <Printer aria-hidden /> Label
            </Button>
            {canAct && shipment.next_statuses.length > 0 && (
              <Button onClick={() => setUpdating(shipment)}>
                <Truck aria-hidden /> Update
              </Button>
            )}
          </div>
        </div>
      ))}
      <ShipmentUpdateDialog shipment={updating} onClose={() => setUpdating(null)} />
    </div>
  );
}
