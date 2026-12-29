import { useEffect, useState } from 'react';
import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ClipboardList, IdCard, ImageIcon, ListChecks, Package, Trash2 } from 'lucide-react';
import { getNonFieldErrors } from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  BackLink,
  ConsoleButton as Button,
  ConsoleHeader,
  ConsoleInput as Input,
  LoadError,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
  ConsoleTextarea as Textarea,
  PageSkeleton,
  SectionCard,
  StickyActionBar,
} from '../components/console';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ROUTES } from '@/constants/app-config';
import { AttributesEditor } from '../components/catalog/attributes-editor';
import { ProductImagesEditor } from '../components/catalog/product-images-editor';
import { SpecsEditor } from '../components/catalog/specs-editor';
import { useCatalogMeta, useDeleteProduct, useProduct, useSaveProduct } from '../hooks';
import { CardSidesEditor } from '../components/catalog/card-sides-editor';
import {
  draftFromProduct,
  isIdCardKind,
  kindForCategory,
  productDraftErrors,
  productFormData,
  type ProductDraft,
} from '../utils/product-form';

const CATALOG_PRODUCTS = `${ROUTES.PLATFORM.CATALOG}?tab=products`;

/**
 * The draft remembers the route it was filled for, so a refetch (after a save, on focus)
 * keeps the edits; the form is locked while saving and the save's answer becomes the new
 * draft. For ID cards the front / back pictures have their own section, so the gallery
 * leaves them out.
 */
export default function ProductEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isNew = !id;
  const { data: meta } = useCatalogMeta();
  const { data: product, isError, isFetching, refetch } = useProduct(id);
  const save = useSaveProduct();
  const remove = useDeleteProduct();
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [draftFor, setDraftFor] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fromCategory = searchParams.get('category');
  const routeKey = id ?? `new:${fromCategory ?? ''}`;

  useEffect(() => {
    if (!meta || draftFor === routeKey || (!isNew && product?.id !== id)) {
      return;
    }
    const category = fromCategory ?? meta.categories[0]?.public_id ?? '';
    setDraft(
      draftFromProduct(isNew ? undefined : product, {
        category,
        kind: kindForCategory(meta, category),
      })
    );
    setDraftFor(routeKey);
  }, [draftFor, fromCategory, id, isNew, meta, product, routeKey]);

  if (!isNew && isError && !product) {
    return (
      <div className="space-y-4">
        <BackLink to={CATALOG_PRODUCTS} history={false} trail={['Store', 'Products']} />
        <LoadError what="this product" onRetry={() => refetch()} retrying={isFetching} />
      </div>
    );
  }
  if (!meta || !draft || draftFor !== routeKey) {
    return <PageSkeleton />;
  }

  // Nothing changes while a save is on its way: its answer becomes the new draft.
  const set = (patch: Partial<ProductDraft>) => {
    if (!save.isPending) {
      setDraft((current) => current && { ...current, ...patch });
    }
  };
  const isIdCard = isIdCardKind(draft.kind);
  const cardImageIds = new Set(
    Object.values(product?.card_images ?? {})
      .filter(Boolean)
      .map((image) => image?.id)
  );
  const galleryImages = (product?.images ?? []).filter(
    (image) => !isIdCard || !cardImageIds.has(image.id)
  );

  const submit = () => {
    const found = productDraftErrors(draft, product);
    setErrors(found);
    if (found.length) {
      return;
    }
    save.mutate(
      { id, form: productFormData(draft) },
      {
        onSuccess: (response) => {
          setErrors([]);
          if (isNew) {
            navigate(generatePath(ROUTES.PLATFORM.PRODUCT, { id: response.data.id }), {
              replace: true,
            });
          } else {
            setDraft(draftFromProduct(response.data, { category: '', kind: '' }));
          }
        },
        onError: (error) => setErrors(getNonFieldErrors(error)),
      }
    );
  };

  return (
    <fieldset disabled={save.isPending} className="min-w-0 space-y-4 pb-24">
      <BackLink to={CATALOG_PRODUCTS} history={false} trail={['Store', 'Products']} />
      <ConsoleHeader
        title={isNew ? 'Add product' : draft.display_name || 'Edit product'}
        icon={Package}
        description={
          product?.owner && !isNew
            ? `${product.owner.name}'s own ID card: only this school sees it.`
            : 'Details, pictures and properties are saved together in one step.'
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

      <SectionCard title="Details" icon={Package}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="product-name">Name *</Label>
            <Input
              id="product-name"
              value={draft.display_name}
              onChange={(event) => set({ display_name: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Category *</Label>
            <Select
              value={draft.category}
              onValueChange={(category) => set({ category, kind: kindForCategory(meta, category) })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {meta.categories.map((category) => (
                  <SelectItem key={category.public_id} value={category.public_id}>
                    {category.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Product type</Label>
            <div className="flex h-10 items-center rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700">
              {meta.kinds.find((kind) => kind.value === draft.kind)?.label ?? draft.kind}
            </div>
            <p className="text-xs text-slate-500">Set by the category.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="product-price">Price (₹)</Label>
              <Input
                id="product-price"
                type="number"
                min={0}
                step="0.01"
                value={draft.default_price}
                onChange={(event) => set({ default_price: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-unit">Per</Label>
              <Input
                id="product-unit"
                value={draft.unit_label}
                maxLength={20}
                onChange={(event) => set({ unit_label: event.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="product-description">Description</Label>
            <Textarea
              id="product-description"
              rows={3}
              value={draft.description}
              onChange={(event) => set({ description: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-order">Display order</Label>
            <Input
              id="product-order"
              type="number"
              value={draft.display_order}
              onChange={(event) => set({ display_order: Number(event.target.value) })}
            />
          </div>
          <div className="flex items-center gap-3 pt-6">
            <Switch
              id="product-available"
              checked={draft.is_available}
              onCheckedChange={(is_available) => set({ is_available })}
            />
            <Label htmlFor="product-available">Available to schools</Label>
          </div>
        </div>
      </SectionCard>

      {isIdCard && (
        <SectionCard
          title="Card artwork"
          description="The front and back of the ID card. Both are required before the product can be saved."
          icon={IdCard}
          tone="violet"
        >
          <CardSidesEditor
            saved={product?.card_images}
            picked={{ front: draft.frontImage, back: draft.backImage }}
            onPick={(side, file) =>
              set(side === 'front' ? { frontImage: file } : { backImage: file })
            }
          />
        </SectionCard>
      )}

      <SectionCard
        title={isIdCard ? 'More pictures' : 'Pictures'}
        description={
          isIdCard
            ? 'Optional extra photos (lanyard, holder, samples) shown after the card sides.'
            : 'Upload product photos. Schools see these in their store.'
        }
        icon={ImageIcon}
        tone="teal"
      >
        <ProductImagesEditor
          saved={galleryImages}
          removed={draft.removeImages}
          primary={draft.primaryImage}
          newImages={draft.newImages}
          maxImages={isIdCard ? Math.max(0, meta.max_images - 2) : meta.max_images}
          allowPrimary={!isIdCard}
          onToggleRemove={(imageId) =>
            set({
              removeImages: draft.removeImages.includes(imageId)
                ? draft.removeImages.filter((item) => item !== imageId)
                : [...draft.removeImages, imageId],
            })
          }
          onPrimary={(primaryImage) => set({ primaryImage })}
          onAdd={(files) => set({ newImages: [...draft.newImages, ...files] })}
          onDropNew={(index) =>
            set({ newImages: draft.newImages.filter((_, position) => position !== index) })
          }
        />
      </SectionCard>

      <SectionCard
        title="Properties"
        description="What the school chooses or fills in (size, colour, ID card template, ...)"
        icon={ListChecks}
        tone="blue"
      >
        <AttributesEditor
          attributes={draft.attributes}
          inputTypes={meta.input_types}
          scopes={meta.scopes}
          onChange={(attributes) => set({ attributes })}
        />
      </SectionCard>

      <SectionCard
        title="Specifications"
        description="Facts shown on the product page"
        icon={ClipboardList}
        tone="amber"
      >
        <SpecsEditor specs={draft.specs} onChange={(specs) => set({ specs })} />
      </SectionCard>

      <StickyActionBar
        onCancel={() => navigate(CATALOG_PRODUCTS)}
        onSubmit={submit}
        saving={save.isPending}
        submitLabel={isNew ? 'Create product' : 'Save product'}
      />

      <DeleteConfirmationDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        itemName={draft.display_name}
        description="The product disappears from every school's store. Placed orders keep their copy."
        isDeleting={remove.isPending}
        onConfirm={() => id && remove.mutate(id, { onSuccess: () => navigate(CATALOG_PRODUCTS) })}
      />
    </fieldset>
  );
}
