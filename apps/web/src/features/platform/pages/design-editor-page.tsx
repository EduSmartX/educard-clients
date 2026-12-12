import { useEffect, useState } from 'react';
import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Code2, Eye, IdCard, ImageIcon, Loader2, Save, Trash2 } from 'lucide-react';
import { getNonFieldErrors, type PlatformIdCardProduct } from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  ConsoleButton as Button,
  ConsoleHeader,
  InfoNote,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
  ConsoleTabList,
  ConsoleTextarea as Textarea,
} from '../components/console';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/app-config';
import { SectionCard } from '../components/common';
import { BackgroundPicker } from '../components/catalog/background-picker';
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
const NONE = '__none__';
const CODE_CLASS = 'min-h-[260px] bg-[#fbfbfd] font-mono text-2xs leading-relaxed md:text-2xs';

export default function DesignEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isNew = !id;
  const { data: meta } = useCatalogMeta();
  const { data: design, isLoading } = useDesign(id);
  const save = useSaveDesign();
  const remove = useDeleteDesign();
  const [draft, setDraft] = useState<DesignDraft | null>(null);
  const [side, setSide] = useState<CardSide>('front');
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const preview = useDesignPreview(draft, id, side);

  useEffect(() => {
    if (isNew || design) {
      const next = draftFromDesign(design);
      // "Add design" from a product row opens the editor with that product chosen.
      const fromProduct = searchParams.get('product');
      setDraft(isNew && fromProduct ? { ...next, product: fromProduct } : next);
    }
  }, [design, isNew, searchParams]);

  if (!meta || !draft || (!isNew && isLoading)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-1/2" />
        <Skeleton className="h-[480px] rounded-2xl" />
      </div>
    );
  }

  const set = (patch: Partial<DesignDraft>) => setDraft({ ...draft, ...patch });
  const isPortrait = draft.orientation === 'portrait';
  // EduCard library designs belong to exactly one ID card product; a school's own may be loose.
  const isLibrary = !design?.owner;
  const chosenProduct = meta.id_card_products.find((item) => item.public_id === draft.product);
  const takenBy = (item: PlatformIdCardProduct) =>
    item.design && item.design.public_id !== id ? item.design : null;
  const freeProducts = meta.id_card_products.filter((item) => !takenBy(item));

  const chooseProduct = (value: string) => {
    const next = meta.id_card_products.find((item) => item.public_id === value);
    // Library designs follow the product's artwork: a new product brings its own front / back.
    const follow = isLibrary && !isNew;
    set({
      product: value === NONE ? '' : value,
      removeFront:
        follow && Boolean(next?.front_url) && !draft.frontFile ? true : draft.removeFront,
      removeBack: follow && Boolean(next?.back_url) && !draft.backFile ? true : draft.removeBack,
    });
  };

  const submit = () => {
    const found = [
      !draft.name.trim() && 'Give the design a name.',
      isLibrary && !draft.product && 'Choose the ID card product this design is for.',
    ].filter((message): message is string => Boolean(message));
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
          }
        },
        onError: (error) => setErrors(getNonFieldErrors(error)),
      }
    );
  };

  return (
    <div className="space-y-4 pb-24">
      <button
        type="button"
        onClick={() => navigate(CATALOG_DESIGNS)}
        className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Store / ID card designs
      </button>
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
          <Button
            variant="outline"
            className="border-rose-200 text-rose-600 hover:bg-rose-50"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Delete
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
        <div className="min-w-0 space-y-4">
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
              <div className="space-y-2">
                <Label>ID card product{isLibrary && ' *'}</Label>
                <Select
                  value={draft.product || (isLibrary ? '' : NONE)}
                  onValueChange={chooseProduct}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose the product this design is for" />
                  </SelectTrigger>
                  <SelectContent>
                    {!isLibrary && <SelectItem value={NONE}>Any ID card product</SelectItem>}
                    {meta.id_card_products.map((product) => {
                      const taken = isLibrary ? takenBy(product) : null;
                      return (
                        <SelectItem
                          key={product.public_id}
                          value={product.public_id}
                          disabled={Boolean(taken)}
                        >
                          {product.display_name}
                          {taken && ` · has “${taken.name}”`}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {isLibrary && isNew && freeProducts.length === 0 && (
                  <InfoNote>
                    Every ID card product already has a design (one per product). Add an ID card
                    product with its front and back pictures first, or edit an existing design.
                  </InfoNote>
                )}
              </div>
              {(design?.school_products.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <Label>School product</Label>
                  <Select
                    value={draft.organization_product || NONE}
                    onValueChange={(value) =>
                      set({ organization_product: value === NONE ? '' : value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not tied to one product</SelectItem>
                      {design?.school_products.map((product) => (
                        <SelectItem key={product.public_id} value={product.public_id}>
                          {product.display_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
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
                onRemovedChange={(removeFront) => set({ removeFront })}
              />
              <BackgroundPicker
                label="Back"
                portrait={draft.orientation === 'portrait'}
                savedUrl={design?.back_url ?? ''}
                productUrl={chosenProduct?.back_url}
                file={draft.backFile}
                removed={draft.removeBack}
                onFile={(backFile) => set({ backFile })}
                onRemovedChange={(removeBack) => set({ removeBack })}
              />
            </div>
            {chosenProduct && (!chosenProduct.front_url || !chosenProduct.back_url) && (
              <InfoNote className="mt-3">
                {chosenProduct.display_name} is missing its{' '}
                {!chosenProduct.front_url && !chosenProduct.back_url
                  ? 'front and back pictures'
                  : !chosenProduct.front_url
                    ? 'front picture'
                    : 'back picture'}
                . Add them on the product so every design starts from them.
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
                  onGenerated={(html) => setDraft({ ...draft, front_html: html })}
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
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <SectionCard
            title="Live preview"
            description="Sample student details, rendered exactly as printed"
            icon={Eye}
            tone="blue"
            action={
              <div className="flex rounded-[7px] border border-slate-200 bg-white p-0.5">
                {CARD_SIDES.map((value) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={side === value ? 'default' : 'ghost'}
                    className="h-7 px-3 capitalize"
                    onClick={() => setSide(value)}
                  >
                    {value}
                  </Button>
                ))}
              </div>
            }
          >
            <div
              className={
                isPortrait ? 'mx-auto aspect-[0.63] max-w-[260px]' : 'aspect-[1.586] w-full'
              }
            >
              {preview.url ? (
                <img
                  src={preview.url}
                  alt={`${side} side preview`}
                  className={`h-full w-full rounded-xl object-contain shadow-md transition-opacity ${
                    preview.isLoading ? 'opacity-60' : ''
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

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:pr-24 lg:pl-[206px]">
        <div className="mx-auto flex max-w-6xl justify-end gap-2">
          <Button variant="outline" onClick={() => navigate(CATALOG_DESIGNS)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isNew ? 'Create design' : 'Save design'}
          </Button>
        </div>
      </div>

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
