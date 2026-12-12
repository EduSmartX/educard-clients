import { useEffect, useState } from 'react';
import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  IdCard,
  ImageIcon,
  ListChecks,
  Loader2,
  Package,
  Save,
  Trash2,
} from 'lucide-react';
import { getNonFieldErrors } from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import {
  ConsoleButton as Button,
  ConsoleHeader,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleSelectTrigger as SelectTrigger,
  ConsoleTextarea as Textarea,
} from '../components/console';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ROUTES } from '@/constants/app-config';
import { SectionCard } from '../components/common';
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

export default function ProductEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isNew = !id;
  const { data: meta } = useCatalogMeta();
  const { data: product, isLoading } = useProduct(id);
  const save = useSaveProduct();
  const remove = useDeleteProduct();
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!meta || (!isNew && !product)) {
      return;
    }
    const category = searchParams.get('category') ?? meta.categories[0]?.public_id ?? '';
    setDraft(
      draftFromProduct(product, {
        category,
        kind: kindForCategory(meta, category),
      })
    );
  }, [meta, product, isNew, searchParams]);

  if (!meta || !draft || (!isNew && isLoading)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-1/2" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  const set = (patch: Partial<ProductDraft>) => setDraft({ ...draft, ...patch });
  const isIdCard = isIdCardKind(draft.kind);
  // ID cards: the front / back pictures have their own section, so the gallery leaves them out.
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
    <div className="space-y-4 pb-24">
      <button
        type="button"
        onClick={() => navigate(CATALOG_PRODUCTS)}
        className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Store / Products
      </button>
      <ConsoleHeader
        title={isNew ? 'Add product' : draft.display_name || 'Edit product'}
        icon={Package}
        description="Details, pictures and properties are saved together in one step."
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

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:pr-24 lg:pl-[206px]">
        <div className="mx-auto flex max-w-6xl justify-end gap-2">
          <Button variant="outline" onClick={() => navigate(CATALOG_PRODUCTS)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isNew ? 'Create product' : 'Save product'}
          </Button>
        </div>
      </div>

      <DeleteConfirmationDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        itemName={draft.display_name}
        description="The product disappears from every school's store. Placed orders keep their copy."
        isDeleting={remove.isPending}
        onConfirm={() => id && remove.mutate(id, { onSuccess: () => navigate(CATALOG_PRODUCTS) })}
      />
    </div>
  );
}
