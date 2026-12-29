import { useEffect, useState } from 'react';
import { generatePath, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Code2, Eye, IdCard, ImageIcon, Trash2 } from 'lucide-react';
import {
  getNonFieldErrors,
  type PlatformDesignDetail,
  type PlatformIdCardProduct,
} from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  BackLink,
  ConsoleButton as Button,
  ConsoleHeader,
  InfoNote,
  LoadError,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSearchSelect,
  ConsoleSelectTrigger as SelectTrigger,
  ConsoleTabList,
  ConsoleTextarea as Textarea,
  PageSkeleton,
  SectionCard,
  StickyActionBar,
} from '../components/console';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/app-config';
import { BackgroundPicker } from '../components/catalog/background-picker';
import { IdCardFieldsPanel } from '../components/catalog/id-card-fields-panel';
import { StarterHtmlBuilder } from '../components/catalog/starter-html-builder';
import {
  useCatalogMeta,
  useDeleteDesign,
  useDesign,
  useDesignPreview,
  useSaveDesign,
} from '../hooks';
import {
  CARD_SIDES,
  designFormData,
  draftFromDesign,
  type CardSide,
  type DesignDraft,
} from '../utils/design-form';

const CATALOG_DESIGNS = `${ROUTES.PLATFORM.CATALOG}?tab=designs`;
const CODE_CLASS = 'min-h-[260px] bg-[#fbfbfd] font-mono text-2xs leading-relaxed md:text-2xs';
const NO_REMOVALS: Readonly<Record<CardSide, boolean>> = { front: false, back: false };

/** "front and back pictures", "front picture", "back picture", or null if it has both. */
function missingPictures(product: PlatformIdCardProduct | undefined) {
  if (!product || (product.front_url && product.back_url)) {
    return null;
  }
  if (!product.front_url && !product.back_url) {
    return 'front and back pictures';
  }
  return product.front_url ? 'back picture' : 'front picture';
}

/** What must be fixed before the design can be saved. */
function draftErrors(draft: DesignDraft, isLibrary: boolean) {
  return [
    !draft.name.trim() && 'Give the design a name.',
    isLibrary && !draft.product && 'Choose the ID card product this design is for.',
  ].filter((message): message is string => Boolean(message));
}

function SideToggle({
  side,
  onSide,
}: Readonly<{ side: CardSide; onSide: (side: CardSide) => void }>) {
  return (
    <div className="flex rounded-[7px] border border-slate-200 bg-white p-0.5">
      {CARD_SIDES.map((value) => (
        <Button
          key={value}
          type="button"
          size="sm"
          variant={side === value ? 'default' : 'ghost'}
          className="h-7 px-3 capitalize"
          onClick={() => onSide(value)}
        >
          {value}
        </Button>
      ))}
    </div>
  );
}

/** A library design picks one free ID card product; a school's own shows the one made for it. */
function DesignProductField({
  design,
  isNew,
  products,
  value,
  onChoose,
}: Readonly<{
  design: PlatformDesignDetail | undefined;
  isNew: boolean;
  products: PlatformIdCardProduct[];
  value: string;
  onChoose: (product: string) => void;
}>) {
  if (design?.owner) {
    return (
      <div className="space-y-2">
        <Label>Product</Label>
        {design.product ? (
          <Link
            to={generatePath(ROUTES.PLATFORM.PRODUCT, { id: design.product })}
            className="flex h-10 items-center rounded-md border border-slate-200 px-3 text-sm text-violet-700 hover:underline"
          >
            {design.product_name}
          </Link>
        ) : (
          <p className="flex h-10 items-center text-sm text-slate-500">Not made yet</p>
        )}
        <p className="text-2xs text-slate-500">
          {design.owner}’s own ID card product, made when EduCard started this design.
        </p>
      </div>
    );
  }
  const takenBy = (item: PlatformIdCardProduct) =>
    item.design && item.design.public_id !== design?.id ? item.design : null;
  const allTaken = products.every((item) => takenBy(item));
  return (
    <div className="space-y-2">
      <Label>ID card product *</Label>
      <ConsoleSearchSelect
        options={products.map((product) => {
          const taken = takenBy(product);
          return {
            value: product.public_id,
            label: product.display_name,
            description: taken ? `Has “${taken.name}”` : undefined,
            disabled: Boolean(taken),
          };
        })}
        value={value}
        onValueChange={onChoose}
        placeholder="Choose the product this design is for"
        searchPlaceholder="Search products…"
        aria-label="ID card product"
      />
      {isNew && allTaken && (
        <InfoNote>
          Every ID card product already has a design (one per product). Add an ID card product with
          its front and back pictures first, or edit an existing design.
        </InfoNote>
      )}
    </div>
  );
}

/**
 * The draft remembers the route it was filled for, so a refetch (after a save, on focus)
 * keeps the edits, and sides the admin removed by hand are kept apart from removals that
 * follow a product change. "Add design" from a product row (?product=) opens with that
 * product chosen. EduCard library designs belong to exactly one ID card product; a
 * school's own may be loose.
 */
export default function DesignEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isNew = !id;
  const { data: meta } = useCatalogMeta();
  const { data: design, isError, isFetching, refetch } = useDesign(id);
  const save = useSaveDesign();
  const remove = useDeleteDesign();
  const [draft, setDraft] = useState<DesignDraft | null>(null);
  const [draftFor, setDraftFor] = useState<string | null>(null);
  const [removedByHand, setRemovedByHand] = useState(NO_REMOVALS);
  const [side, setSide] = useState<CardSide>('front');
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const preview = useDesignPreview(draft, id, side);
  const fromProduct = searchParams.get('product') ?? '';
  const routeKey = id ?? `new:${fromProduct}`;

  useEffect(() => {
    if (draftFor === routeKey || (!isNew && design?.id !== id)) {
      return;
    }
    const next = draftFromDesign(isNew ? undefined : design);
    setDraft(isNew && fromProduct ? { ...next, product: fromProduct } : next);
    setRemovedByHand(NO_REMOVALS);
    setDraftFor(routeKey);
  }, [design, draftFor, fromProduct, id, isNew, routeKey]);

  if (!isNew && isError && !design) {
    return (
      <div className="space-y-4">
        <BackLink to={CATALOG_DESIGNS} history={false} trail={['Store', 'ID card designs']} />
        <LoadError what="this design" onRetry={() => refetch()} retrying={isFetching} />
      </div>
    );
  }
  if (!meta || !draft || draftFor !== routeKey) {
    return <PageSkeleton />;
  }

  // Nothing changes while a save is on its way: its answer becomes the new draft.
  const set = (patch: Partial<DesignDraft>) => {
    if (!save.isPending) {
      setDraft((current) => current && { ...current, ...patch });
    }
  };
  const setRemoved = (which: CardSide, removed: boolean) => {
    if (save.isPending) {
      return;
    }
    setRemovedByHand((current) => ({ ...current, [which]: removed }));
    set(which === 'front' ? { removeFront: removed } : { removeBack: removed });
  };
  const isPortrait = draft.orientation === 'portrait';
  const isLibrary = !design?.owner;
  const chosenProduct = meta.id_card_products.find((item) => item.public_id === draft.product);

  // Library designs follow the product's artwork: a different product brings its own
  // front / back, and going back to the saved product keeps the design's own pictures.
  const chooseProduct = (product: string) => {
    const next = meta.id_card_products.find((item) => item.public_id === product);
    const follow = !isNew && product !== (design?.product ?? '');
    set({
      product,
      removeFront: removedByHand.front || (follow && Boolean(next?.front_url) && !draft.frontFile),
      removeBack: removedByHand.back || (follow && Boolean(next?.back_url) && !draft.backFile),
    });
  };
  const missing = missingPictures(chosenProduct);
  const hasOriginal = Boolean(design?.original_front_url || design?.original_back_url);
  const originalUrl =
    (side === 'front' ? design?.original_front_url : design?.original_back_url) ?? '';
  const sideToggle = <SideToggle side={side} onSide={setSide} />;

  const submit = () => {
    const found = draftErrors(draft, isLibrary);
    if (found.length) {
      setErrors(found);
      return;
    }
    save.mutate(
      { id, form: designFormData(draft) },
      {
        onSuccess: (response) => {
          setErrors([]);
          if (isNew) {
            navigate(generatePath(ROUTES.PLATFORM.DESIGN, { id: response.data.id }), {
              replace: true,
            });
          } else {
            setDraft(draftFromDesign(response.data));
            setRemovedByHand(NO_REMOVALS);
          }
        },
        onError: (error) => setErrors(getNonFieldErrors(error)),
      }
    );
  };

  return (
    <div className="space-y-4 pb-24">
      <BackLink to={CATALOG_DESIGNS} history={false} trail={['Store', 'ID card designs']} />
      <ConsoleHeader
        title={isNew ? 'Add ID card design' : draft.name || 'Edit design'}
        icon={IdCard}
        description={
          design?.owner
            ? `${design.owner}'s own design`
            : 'EduCard library design: every school can choose it'
        }
      >
        {!isNew && (
          <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2 aria-hidden /> Delete
          </Button>
        )}
      </ConsoleHeader>

      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              {errors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
          <SectionCard title="Details" icon={IdCard}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="design-name">Name *</Label>
                <Input
                  id="design-name"
                  value={draft.name}
                  onChange={(event) => set({ name: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Orientation</Label>
                <Select
                  value={draft.orientation}
                  onValueChange={(orientation) => set({ orientation })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {meta.orientations.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="design-description">Description</Label>
                <Input
                  id="design-description"
                  value={draft.description}
                  maxLength={300}
                  onChange={(event) => set({ description: event.target.value })}
                />
              </div>
              <DesignProductField
                design={isNew ? undefined : design}
                isNew={isNew}
                products={meta.id_card_products}
                value={draft.product}
                onChoose={chooseProduct}
              />
              <div className="space-y-2">
                <Label htmlFor="design-order">Display order</Label>
                <Input
                  id="design-order"
                  type="number"
                  value={draft.display_order}
                  onChange={(event) => set({ display_order: Number(event.target.value) })}
                />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch
                  id="design-active"
                  checked={draft.is_active}
                  onCheckedChange={(is_active) => set({ is_active })}
                />
                <Label htmlFor="design-active">Schools can choose it</Label>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Card images"
            description="Filled in from the chosen product's front and back pictures. Upload an image only to override a side. Printed behind the HTML at full card size (85.6 × 54 mm)."
            icon={ImageIcon}
            tone="teal"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <BackgroundPicker
                label="Front"
                portrait={draft.orientation === 'portrait'}
                savedUrl={design?.front_url ?? ''}
                productUrl={chosenProduct?.front_url}
                file={draft.frontFile}
                removed={draft.removeFront}
                onFile={(frontFile) => set({ frontFile })}
                onRemovedChange={(removed) => setRemoved('front', removed)}
              />
              <BackgroundPicker
                label="Back"
                portrait={draft.orientation === 'portrait'}
                savedUrl={design?.back_url ?? ''}
                productUrl={chosenProduct?.back_url}
                file={draft.backFile}
                removed={draft.removeBack}
                onFile={(backFile) => set({ backFile })}
                onRemovedChange={(removed) => setRemoved('back', removed)}
              />
            </div>
            {chosenProduct && missing && (
              <InfoNote className="mt-3">
                {chosenProduct.display_name} is missing its {missing}. Add them on the product so
                every design starts from them.
              </InfoNote>
            )}
          </SectionCard>

          <SectionCard
            title="Card HTML"
            description="Django template HTML with {{ student.* }} and {{ school.* }} details."
            icon={Code2}
          >
            <Tabs defaultValue={isNew ? 'starter' : 'front'}>
              <ConsoleTabList
                tabs={[
                  { value: 'starter', label: 'Starter' },
                  { value: 'front', label: 'Front' },
                  { value: 'back', label: 'Back' },
                  { value: 'css', label: 'Extra CSS' },
                ]}
              />
              <TabsContent value="starter" className="mt-4">
                <StarterHtmlBuilder
                  cardFields={meta.card_fields}
                  orientation={draft.orientation}
                  onGenerated={(html) => set({ front_html: html })}
                />
              </TabsContent>
              <TabsContent value="front" className="mt-4">
                <Textarea
                  className={CODE_CLASS}
                  spellCheck={false}
                  value={draft.front_html}
                  onChange={(event) => set({ front_html: event.target.value })}
                  aria-label="Front HTML"
                />
              </TabsContent>
              <TabsContent value="back" className="mt-4">
                <Textarea
                  className={CODE_CLASS}
                  spellCheck={false}
                  value={draft.back_html}
                  placeholder="Leave empty for a single-sided card"
                  onChange={(event) => set({ back_html: event.target.value })}
                  aria-label="Back HTML"
                />
              </TabsContent>
              <TabsContent value="css" className="mt-4">
                <Textarea
                  className={CODE_CLASS}
                  spellCheck={false}
                  value={draft.extra_css}
                  onChange={(event) => set({ extra_css: event.target.value })}
                  aria-label="Extra CSS"
                />
              </TabsContent>
            </Tabs>
            <p className="text-2xs mt-3 text-slate-500">
              School details: {meta.school_fields.join(', ')}. Everything else comes from the
              student.
            </p>
          </SectionCard>

          {design?.owner_id && id && (
            <IdCardFieldsPanel organization={design.owner_id} design={id} />
          )}
        </fieldset>

        <div className="space-y-6 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-y-auto">
          {hasOriginal && (
            <SectionCard
              title="Original template"
              description={
                design?.original_from_request
                  ? 'What the school sent, to compare fonts, colours and layout'
                  : "This design's own artwork, to compare with the preview"
              }
              icon={ImageIcon}
              tone="violet"
              action={sideToggle}
            >
              <div
                className={
                  isPortrait ? 'mx-auto aspect-[0.63] max-w-[260px]' : 'aspect-[1.586] w-full'
                }
              >
                {originalUrl ? (
                  <a href={originalUrl} target="_blank" rel="noreferrer" title="Open full size">
                    <img
                      src={originalUrl}
                      alt={`Original ${side} side`}
                      className="h-full w-full rounded-xl border border-slate-200 bg-white object-contain"
                    />
                  </a>
                ) : (
                  <div className="text-2xs flex h-full w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-500">
                    No {side} side
                  </div>
                )}
              </div>
            </SectionCard>
          )}
          <SectionCard
            title="Live preview"
            description="Sample student details, rendered exactly as printed"
            icon={Eye}
            tone="blue"
            action={hasOriginal ? undefined : sideToggle}
          >
            <div
              className={
                isPortrait ? 'mx-auto aspect-[0.63] max-w-[260px]' : 'aspect-[1.586] w-full'
              }
            >
              {preview.image ? (
                <img
                  src={preview.image.url}
                  alt={`${preview.image.side} side preview`}
                  className={`h-full w-full rounded-xl object-contain shadow-md transition-opacity ${
                    preview.isLoading || preview.image.side !== side ? 'opacity-60' : ''
                  }`}
                />
              ) : (
                <Skeleton className="h-full w-full rounded-xl" />
              )}
            </div>
            {preview.error && <p className="text-2xs mt-3 text-rose-600">{preview.error}</p>}
          </SectionCard>
        </div>
      </div>

      <StickyActionBar
        onCancel={() => navigate(CATALOG_DESIGNS)}
        onSubmit={submit}
        saving={save.isPending}
        submitLabel={isNew ? 'Create design' : 'Save design'}
      />

      <DeleteConfirmationDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        itemName={draft.name}
        description="Schools can no longer pick it. Cards already ordered keep their design."
        isDeleting={remove.isPending}
        onConfirm={() => id && remove.mutate(id, { onSuccess: () => navigate(CATALOG_DESIGNS) })}
      />
    </div>
  );
}
