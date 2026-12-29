/**
 * Send the school's own ID card artwork and design notes to EduCard, who turn it into a
 * print design that fills in each student's photo, name, class and so on. With
 * ?edit=<request id> the same page changes a request already sent, until it is Ready.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FileImage,
  ImagePlus,
  Palette,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DESIGN_NOTES_MAX_LENGTH,
  PRODUCT_KIND,
  getErrorMessage,
  isRefusedRequestError,
  type IdCardDesignRequestDetail,
} from '@educard/shared';
import { LoadErrorNotice } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import {
  ClassScopePicker,
  WHOLE_SCHOOL_SCOPE,
  isScopeComplete,
  scopeClassIds,
  useGradeOptions,
  type ClassScope,
} from '../components/class-scope-picker';
import { OptionPill, OrderStep } from '../components/order/order-step';
import {
  useCatalog,
  useIdCardRequest,
  useSubmitIdCardRequest,
  useUpdateIdCardRequest,
} from '../hooks/use-store';
import { idCardRequestPath } from '../utils/store-format';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_MB = 5;

function formatSize(bytes: number): string {
  return bytes > 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface ArtworkDropProps {
  /** Which side of the card this box takes ("Front" / "Back"). */
  side: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** The artwork already sent (when editing); kept unless a new file is chosen. */
  existingUrl?: string;
}

/** Click or drag an image onto the box; shows a preview once chosen. */
function ArtworkDrop({ side, file, onChange, existingUrl }: Readonly<ArtworkDropProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const accept = (next: File | undefined) => {
    if (!next) {
      return;
    }
    if (!ACCEPTED_TYPES.includes(next.type)) {
      toast.error('Choose a PNG, JPG or WebP image');
      return;
    }
    if (next.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`Choose an image under ${MAX_SIZE_MB} MB`);
      return;
    }
    onChange(next);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPTED_TYPES.join(',')}
      className="hidden"
      aria-label={`${side} artwork file`}
      onChange={(event) => {
        accept(event.target.files?.[0]);
        // Cleared so choosing the same file again (after "Keep the one sent") still fires.
        event.currentTarget.value = '';
      }}
    />
  );

  if (!file && existingUrl) {
    return (
      <div className="space-y-3">
        <div className="bg-muted flex h-56 items-center justify-center rounded-xl border p-4">
          <img
            src={getMediaUrl(existingUrl)}
            alt={`${side} you sent`}
            className="max-h-full rounded-lg object-contain shadow-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">The {side.toLowerCase()} you sent</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Replace ${side.toLowerCase()} artwork`}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus className="mr-1 h-4 w-4" aria-hidden />
            Replace
          </Button>
        </div>
        {fileInput}
      </div>
    );
  }

  if (file) {
    return (
      <div className="space-y-3">
        <div className="bg-muted flex h-56 items-center justify-center rounded-xl border p-4">
          <img
            src={previewUrl}
            alt={`${side} of your card`}
            className="max-h-full rounded-lg object-contain shadow-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <FileImage className="h-4 w-4 shrink-0 text-sky-600" aria-hidden />
            <span className="truncate font-medium">{file.name}</span>
            <span className="text-muted-foreground shrink-0">{formatSize(file.size)}</span>
          </span>
          <span className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label={`Change ${side.toLowerCase()} artwork`}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus className="mr-1 h-4 w-4" aria-hidden />
              Change
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Remove ${side.toLowerCase()} artwork`}
              onClick={() => onChange(null)}
            >
              <Trash2 className="mr-1 h-4 w-4" aria-hidden />
              {existingUrl ? 'Keep the one sent' : 'Remove'}
            </Button>
          </span>
        </div>
        {fileInput}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          accept(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          'flex h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 text-center transition-colors',
          dragging
            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/30'
            : 'border-sky-200 hover:border-sky-400 hover:bg-sky-50/50'
        )}
      >
        <span className="rounded-full bg-sky-100 p-3 text-sky-700">
          <UploadCloud className="h-7 w-7" aria-hidden />
        </span>
        <span className="font-medium">
          Drop the {side.toLowerCase()} of the card here, or click to choose
        </span>
        <span className="text-muted-foreground text-sm">
          PNG, JPG or WebP, up to {MAX_SIZE_MB} MB
        </span>
      </button>
      {fileInput}
    </>
  );
}

/** What the form still needs before it can be sent, or '' when it is complete. */
function missingStep(
  name: string,
  scope: ClassScope,
  front: File | null,
  back: File | null,
  editing: boolean
): string {
  if (!name.trim()) {
    return 'Give the design a name.';
  }
  if (!isScopeComplete(scope)) {
    return 'Choose the classes, or the whole school.';
  }
  if (editing) {
    return '';
  }
  if (!front && !back) {
    return 'Add the front and the back of the card.';
  }
  if (!front) {
    return 'Add the front of the card.';
  }
  if (!back) {
    return 'Add the back of the card.';
  }
  return '';
}

const NEXT_STEPS = [
  'You send the front and back artwork, with notes for the designer.',
  'EduCard accepts it and designs your cards.',
  'EduCard sends sample cards with your students for you to approve or change.',
  'Once you approve, the design is ready to order.',
];

/** Loads the request being edited, then shows the form filled in with it. */
export default function StoreIdCardUploadPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit') ?? '';
  const { data, isLoading, isError, error, refetch, isFetching } = useIdCardRequest(
    editId || undefined
  );

  if (!editId) {
    return <UploadForm />;
  }
  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  const request = data?.data;
  // As on the request page: a failed refresh keeps the form (and what was typed) open.
  if (!request && isError && !isRefusedRequestError(error)) {
    return (
      <LoadErrorNotice
        what="this design request"
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }
  if (!request) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        This design request was not found.{' '}
        <Link className="underline" to={`${ROUTES.STORE.SETUP}?tab=templates`}>
          Back to ID card templates
        </Link>
      </p>
    );
  }
  if (!request.is_open) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        This design is already approved and can no longer be changed.{' '}
        <Link className="underline" to={idCardRequestPath(request.public_id)}>
          View it
        </Link>
      </p>
    );
  }
  return <UploadForm key={request.public_id} editing={request} />;
}

/**
 * The ID card product the design is for. A product named in the link is used only if it is
 * one of the school's ID card products; a stale or wrong link asks the user to choose
 * instead. A new request defaults to the first product; an edited request keeps its own
 * product (none means any ID card product), ignores the link, and sends a product only when
 * the user changes it. Nothing is sent while the products cannot be loaded.
 */
function useCardProductChoice(editing: IdCardDesignRequestDetail | undefined) {
  const [searchParams] = useSearchParams();
  const {
    data: catalog,
    isLoading: catalogLoading,
    isError: catalogFailed,
  } = useCatalog({ page_size: 100 });
  const initialProduct = editing
    ? (editing.product_public_id ?? '')
    : (searchParams.get('product') ?? '');
  const [pickedProduct, setPickedProduct] = useState(initialProduct);
  const products = (catalog?.data ?? []).filter((product) => product.kind === PRODUCT_KIND.ID_CARD);
  const requested = products.find((product) => product.public_id === pickedProduct);
  const anyProduct = Boolean(editing) && !pickedProduct;
  const defaultProduct = anyProduct ? '' : (products[0]?.public_id ?? '');
  const productId = pickedProduct ? (requested?.public_id ?? '') : defaultProduct;
  const needsChoice = products.length > 0 && !productId && !anyProduct;
  let productMissing = '';
  if (catalogFailed && !catalog) {
    productMissing = 'Your ID card products could not be loaded. Reload the page and try again.';
  } else if (catalogLoading || needsChoice) {
    productMissing = 'Choose the ID card product.';
  }
  return {
    products,
    productId,
    productToSend: editing && pickedProduct === initialProduct ? undefined : productId,
    setPickedProduct,
    unknownProduct: Boolean(pickedProduct) && !requested && !catalogLoading && !catalogFailed,
    productMissing,
  };
}

/** Both sides are required for a new design, since EduCard builds the print design from the pair. */
function UploadForm({ editing }: Readonly<{ editing?: IdCardDesignRequestDetail }>) {
  const navigate = useNavigate();
  const { products, productId, productToSend, setPickedProduct, unknownProduct, productMissing } =
    useCardProductChoice(editing);
  const submit = useSubmitIdCardRequest();
  const update = useUpdateIdCardRequest();
  const saving = submit.isPending || update.isPending;

  const [name, setName] = useState(editing?.name ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [scope, setScope] = useState<ClassScope>(
    editing && !editing.for_all_classes
      ? { wholeSchool: false, classIds: editing.class_public_ids }
      : WHOLE_SCHOOL_SCOPE
  );
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);

  // The request lists every section of its grades; the picker holds one per grade.
  const { options: gradeOptions } = useGradeOptions();
  const normalised = useRef(false);
  useEffect(() => {
    if (!editing || editing.for_all_classes || normalised.current || gradeOptions.length === 0) {
      return;
    }
    normalised.current = true;
    const sent = new Set(editing.class_public_ids);
    const classIds = gradeOptions.filter((option) => sent.has(option.value)).map((o) => o.value);
    if (classIds.length > 0) {
      setScope({ wholeSchool: false, classIds });
    }
  }, [editing, gradeOptions]);

  const backToSetup = editing
    ? idCardRequestPath(editing.public_id)
    : `${ROUTES.STORE.SETUP}?tab=templates`;
  const missing = productMissing || missingStep(name, scope, front, back, Boolean(editing));
  const payload = {
    name: name.trim(),
    notes: notes.trim(),
    for_all_classes: scope.wholeSchool,
    class_public_ids: scopeClassIds(scope),
    product_public_id: productToSend,
  };
  const onError = (error: unknown) => toast.error(getErrorMessage(error, 'Could not send'));

  const handleSubmit = () => {
    if (editing) {
      update.mutate(
        { publicId: editing.public_id, payload, front, back },
        {
          onSuccess: () => {
            toast.success(
              front || back
                ? 'New artwork sent. EduCard will look at it again.'
                : 'Design request updated.'
            );
            navigate(backToSetup);
          },
          onError,
        }
      );
      return;
    }
    if (!front || !back) {
      return;
    }
    submit.mutate(
      { payload: { ...payload, product_public_id: productId }, front, back },
      {
        onSuccess: (response) => {
          toast.success("Sent to EduCard. We'll let you know as the design progresses.");
          navigate(idCardRequestPath(response.data.public_id));
        },
        onError,
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link to={backToSetup}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            {editing ? 'Back to the design request' : 'Back to ID card templates'}
          </Link>
        </Button>
        <div className="flex items-center gap-4">
          <span className="rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 p-3 text-white shadow">
            <Palette className="h-7 w-7" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {editing ? `Edit “${editing.name}”` : 'Upload your own ID card design'}
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Send your card artwork. EduCard turns it into a print design that fills in each
              student&apos;s photo, name, class and blood group, and sends you sample cards to
              approve.
            </p>
          </div>
        </div>
        {editing && (
          <p className="max-w-3xl rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
            Changing the name, classes or notes keeps the design where it is. New artwork goes back
            to EduCard as a fresh submission.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <OrderStep
            step={1}
            title="Name your design"
            description="So you can tell your cards apart later."
            complete={Boolean(name.trim())}
          >
            <div className="space-y-2">
              <Label htmlFor="template-name">Design name</Label>
              <Input
                id="template-name"
                maxLength={150}
                placeholder="e.g. 2026 Primary design"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            {unknownProduct && (
              <p className="text-sm text-amber-700 dark:text-amber-400">
                The product in this link is not one of your ID card products. Choose one below.
              </p>
            )}
            {(products.length > 1 || unknownProduct) && products.length > 0 && (
              <div className="space-y-2">
                <Label>For which ID card product?</Label>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="ID card product"
                >
                  {products.map((product) => (
                    <OptionPill
                      key={product.public_id}
                      selected={product.public_id === productId}
                      onClick={() => setPickedProduct(product.public_id)}
                    >
                      {product.name}
                    </OptionPill>
                  ))}
                </div>
              </div>
            )}
          </OrderStep>

          <OrderStep
            step={2}
            title="Where should it be used?"
            description="A class design replaces the school default for those classes only. Pick several classes to give them all the same design."
            complete={isScopeComplete(scope)}
          >
            <ClassScopePicker
              value={scope}
              onChange={setScope}
              wholeSchoolLabel="Whole school (default)"
            />
          </OrderStep>

          <OrderStep
            step={3}
            title="Add the front and back"
            description="Both sides of the card are required: your colours, logo and layout. Student details are added for you."
            complete={Boolean(editing || (front && back))}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  side: 'Front',
                  file: front,
                  onChange: setFront,
                  existingUrl: editing?.front_image_url,
                },
                {
                  side: 'Back',
                  file: back,
                  onChange: setBack,
                  existingUrl: editing?.back_image_url,
                },
              ].map((item) => (
                <div key={item.side} className="space-y-2">
                  <Label>{item.side} *</Label>
                  <ArtworkDrop
                    side={item.side}
                    file={item.file}
                    onChange={item.onChange}
                    existingUrl={item.existingUrl}
                  />
                </div>
              ))}
            </div>
            <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
              <li>Landscape card: 1012 × 638 px. Portrait card: 638 × 1012 px (300 DPI).</li>
              <li>Leave space for the student&apos;s photo and details; EduCard places them.</li>
              <li>Keep important parts away from the edges, which can be trimmed in printing.</li>
            </ul>
          </OrderStep>

          <OrderStep
            step={4}
            title="Notes for the designer"
            description="Optional. Anything EduCard should know: colours to keep, fields that must appear, things to avoid."
            complete={Boolean(notes.trim())}
          >
            <div className="space-y-2">
              <Label htmlFor="design-notes">Design notes</Label>
              <Textarea
                id="design-notes"
                rows={5}
                maxLength={DESIGN_NOTES_MAX_LENGTH}
                placeholder="e.g. Keep the navy and gold colours. Show the blood group and the bus route. Put the school phone number on the back."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
              <p className="text-muted-foreground text-right text-xs">
                {notes.length}/{DESIGN_NOTES_MAX_LENGTH}
              </p>
            </div>
          </OrderStep>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-card overflow-hidden rounded-xl border shadow-sm">
            <div className="border-b bg-gradient-to-r from-sky-50 to-indigo-50 p-4 dark:from-sky-950/40 dark:to-indigo-950/40">
              <p className="font-semibold">What happens next</p>
            </div>
            <ol className="space-y-3 p-4 text-sm">
              {NEXT_STEPS.map((text, index) => (
                <li key={text} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
                    {index + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
            <div className="space-y-2 border-t p-4">
              {missing ? (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {missing}
                </p>
              ) : (
                <p className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                  {editing ? 'Ready to save.' : 'Ready to send.'}
                </p>
              )}
              <Button
                className="w-full"
                size="lg"
                disabled={Boolean(missing) || saving}
                onClick={handleSubmit}
              >
                <Send className="mr-2 h-4 w-4" />
                {saving && 'Sending…'}
                {!saving && (editing ? 'Save changes' : 'Send to EduCard')}
              </Button>
              <Button className="w-full" variant="outline" asChild>
                <Link to={backToSetup}>Cancel</Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
