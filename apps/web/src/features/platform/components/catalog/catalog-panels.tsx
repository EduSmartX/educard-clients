/**
 * The three tabs of the catalog page: products, ID card designs and categories.
 */
import { useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  IdCard,
  ImageOff,
  Package,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  API_ENDPOINTS,
  PRODUCT_KIND,
  type PlatformCategory,
  type PlatformProductRow,
} from '@educard/shared';
import { DeleteConfirmationDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { AuthedImage } from '../common';
import {
  CONSOLE_PRIMARY_BUTTON,
  ConsoleTable,
  EmptyState,
  FilterSelect,
  InfoNote,
  ListCard,
  LoadError,
  RowActions,
  SearchField,
  StatusPill,
  ToneBadge,
  toneForIndex,
  type ConsoleColumn,
} from '../console';
import {
  useCategories,
  useCatalogMeta,
  useDeleteCategory,
  useDesigns,
  useLocalList,
  useProducts,
} from '../../hooks';
import { countOf, formatCurrency, formatNumber } from '../../utils/platform-format';
import { CategoryDialog } from './category-dialog';

const CARD_TILE =
  'group overflow-hidden rounded-[9px] border border-slate-200 bg-white text-left shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition-all hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-[0_8px_20px_-10px_rgba(109,40,217,0.35)] focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none';

function CardGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {['a', 'b', 'c', 'd'].map((key) => (
        <Skeleton key={key} className="h-60 rounded-[9px]" />
      ))}
    </div>
  );
}

/** A product picture; a missing or broken file shows a placeholder instead of a broken icon. */
function ProductPicture({ url, alt }: Readonly<{ url: string; alt: string }>) {
  const [failed, setFailed] = useState(false);
  const src = getMediaUrl(url);
  if (!src || failed) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-300">
        {src ? (
          <ImageOff className="h-8 w-8" aria-hidden />
        ) : (
          <Package className="h-8 w-8" aria-hidden />
        )}
        <span className="text-3xs text-slate-400">
          {src ? 'Picture unavailable' : 'No picture yet'}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain p-2"
    />
  );
}

const ARROW =
  'absolute top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-violet-300 hover:text-violet-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-teal-500/40 focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100';

/**
 * A product's pictures with ‹ › arrows and dots; one picture shows without controls. The
 * index is clamped everywhere, as the list can shrink under it (a refetch drops a picture).
 */
function ProductGallery({ urls, name }: Readonly<{ urls: string[]; name: string }>) {
  const [index, setIndex] = useState(0);
  const count = urls.length;
  const position = count ? Math.min(index, count - 1) : 0;
  const current = count ? urls[position] : '';
  const step = (delta: number) => setIndex((position + delta + count) % count);

  return (
    <>
      <ProductPicture
        key={current}
        url={current}
        alt={count > 1 ? `${name}, picture ${position + 1} of ${count}` : name}
      />
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous picture"
            onClick={() => step(-1)}
            className={cn(ARROW, 'left-2')}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next picture"
            onClick={() => step(1)}
            className={cn(ARROW, 'right-2')}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <div className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center gap-1.5">
            {urls.map((url, dot) => (
              <button
                key={url}
                type="button"
                aria-label={`Show picture ${dot + 1}`}
                aria-current={dot === position}
                onClick={() => setIndex(dot)}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  dot === position
                    ? 'w-4 bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                )}
              />
            ))}
          </div>
          <span className="text-3xs absolute top-2 right-2 z-10 rounded-full bg-slate-900/60 px-1.5 py-px font-medium text-white">
            {position + 1}/{count}
          </span>
        </>
      )}
    </>
  );
}

const DESIGN_LINK =
  'pointer-events-auto relative z-10 inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 text-3xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none';

/** ID card products: its one design (schools can preview it), or a shortcut to make it. */
function DesignLink({ product }: Readonly<{ product: PlatformProductRow }>) {
  if (product.design) {
    return (
      <Link
        to={generatePath(ROUTES.PLATFORM.DESIGN, { id: product.design.public_id })}
        className={cn(
          DESIGN_LINK,
          'border-emerald-200 bg-[#e9f8f0] text-[#16845b] hover:border-emerald-300'
        )}
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden />
        <span className="truncate">Design: {product.design.name}</span>
      </Link>
    );
  }
  return (
    <Link
      to={`${ROUTES.PLATFORM.DESIGN_NEW}?product=${product.public_id}`}
      className={cn(
        DESIGN_LINK,
        'border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300'
      )}
    >
      <AlertTriangle className="h-3 w-3" aria-hidden />
      No design: schools can't preview it · Add design
    </Link>
  );
}

const DESIGN_FILTER = [{ value: 'true', label: 'ID cards without a design' }];

/**
 * Each card has a card-sized link under its picture arrows, so the arrows browse the
 * pictures and the rest of the card opens the product.
 */
export function ProductsPanel() {
  const navigate = useNavigate();
  const { data: meta } = useCatalogMeta();
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState('');
  const [needsDesign, setNeedsDesign] = useState('');
  const list = useLocalList();
  const {
    data: products,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useProducts({
    category,
    kind,
    search: list.search,
    needs_design: needsDesign || undefined,
  });
  const categoryIndex = new Map(meta?.categories.map((item, index) => [item.public_id, index]));

  return (
    <ListCard
      toolbar={
        <>
          <SearchField
            placeholder="Search products by name or category..."
            value={list.search}
            onSearch={list.onSearch}
          />
          <FilterSelect
            allLabel="All categories"
            options={(meta?.categories ?? []).map((item) => ({
              value: item.public_id,
              label: item.display_name,
            }))}
            value={category}
            onChange={setCategory}
          />
          <FilterSelect
            allLabel="All types"
            options={meta?.kinds ?? []}
            value={kind}
            onChange={setKind}
          />
          <FilterSelect
            allLabel="Any design status"
            options={DESIGN_FILTER}
            value={needsDesign}
            onChange={setNeedsDesign}
          />
          <Button
            className={cn(CONSOLE_PRIMARY_BUTTON, 'sm:ml-auto')}
            onClick={() => navigate(ROUTES.PLATFORM.PRODUCT_NEW)}
          >
            <Plus aria-hidden /> Add product
          </Button>
        </>
      }
    >
      {isLoading && <CardGridSkeleton />}
      {isError && !products && (
        <LoadError what="products" onRetry={() => refetch()} retrying={isFetching} />
      )}
      {!isLoading && !isError && !products?.length && (
        <EmptyState icon={Package} title="No products found" description="Try another filter." />
      )}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products?.map((product) => (
          <div key={product.public_id} className={cn(CARD_TILE, 'relative')}>
            <Link
              to={generatePath(ROUTES.PLATFORM.PRODUCT, { id: product.public_id })}
              aria-label={`Edit ${product.display_name}`}
              className="absolute inset-0 rounded-[9px] focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none"
            />
            <div className="pointer-events-none relative aspect-[4/3] overflow-hidden border-b border-slate-100 bg-gradient-to-br from-[#f8f7ff] to-teal-50/50 [&_button]:pointer-events-auto">
              <ProductGallery
                urls={
                  product.image_urls?.length
                    ? product.image_urls
                    : [product.image_url].filter(Boolean)
                }
                name={product.display_name}
              />
              <span className="absolute top-2 left-2 z-10">
                {product.is_available ? (
                  <StatusPill tone="emerald">Available</StatusPill>
                ) : (
                  <StatusPill tone="slate">Hidden</StatusPill>
                )}
              </span>
            </div>
            <div className="pointer-events-none relative space-y-2 px-3.5 py-3">
              <p className="line-clamp-2 text-xs font-semibold text-slate-900 group-hover:text-violet-700">
                {product.display_name}
              </p>
              <div className="flex flex-wrap gap-1">
                <ToneBadge tone={toneForIndex(categoryIndex.get(product.category.public_id) ?? 0)}>
                  {product.category.display_name}
                </ToneBadge>
                <ToneBadge tone="slate">{product.kind_label}</ToneBadge>
                {product.owner && <ToneBadge tone="blue">{product.owner.name} only</ToneBadge>}
              </div>
              {product.kind === PRODUCT_KIND.ID_CARD && <DesignLink product={product} />}
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-sm font-bold text-violet-700">
                  {formatCurrency(product.default_price)}
                  <span className="text-3xs font-normal text-slate-400">
                    {' '}
                    / {product.unit_label}
                  </span>
                </span>
                <span className="text-3xs text-slate-500">
                  {formatNumber(product.published_schools)} school
                  {product.published_schools === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </ListCard>
  );
}

const OWNER_OPTIONS = [{ value: 'library', label: 'EduCard library only' }];

export function DesignsPanel() {
  const navigate = useNavigate();
  const [owner, setOwner] = useState('');
  const { data: designs, isLoading, isError, isFetching, refetch } = useDesigns({ owner });

  return (
    <ListCard
      toolbar={
        <>
          <FilterSelect
            allLabel="All designs"
            options={OWNER_OPTIONS}
            value={owner}
            onChange={setOwner}
          />
          <Button
            className={cn(CONSOLE_PRIMARY_BUTTON, 'sm:ml-auto')}
            onClick={() => navigate(ROUTES.PLATFORM.DESIGN_NEW)}
          >
            <Plus aria-hidden /> Add design
          </Button>
        </>
      }
    >
      {isLoading && <CardGridSkeleton />}
      {isError && !designs && (
        <LoadError what="designs" onRetry={() => refetch()} retrying={isFetching} />
      )}
      {!isLoading && !isError && !designs?.length && (
        <EmptyState icon={IdCard} title="No designs yet" />
      )}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {designs?.map((design) => (
          <button
            key={design.public_id}
            type="button"
            onClick={() => navigate(generatePath(ROUTES.PLATFORM.DESIGN, { id: design.public_id }))}
            className={CARD_TILE}
          >
            <div className="border-b border-slate-100 bg-gradient-to-br from-[#f8f7ff] to-teal-50/50 p-4">
              <AuthedImage
                src={API_ENDPOINTS.PLATFORM.STORE.DESIGN_RENDER(design.public_id, 'front')}
                alt={`${design.name} front`}
                className={cn(
                  'shadow-sm',
                  design.orientation === 'portrait' && 'mx-auto max-h-56 w-auto'
                )}
              />
            </div>
            <div className="space-y-1.5 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-slate-900">{design.name}</p>
                <StatusPill tone={design.is_active ? 'emerald' : 'slate'}>
                  {design.is_active ? 'Active' : 'Hidden'}
                </StatusPill>
              </div>
              <div className="flex flex-wrap gap-1">
                <ToneBadge tone={design.owner ? 'blue' : 'violet'}>
                  {design.owner || 'EduCard library'}
                </ToneBadge>
                {design.product && <ToneBadge tone="teal">{design.product}</ToneBadge>}
                <ToneBadge tone="slate" className="capitalize">
                  {design.orientation}
                </ToneBadge>
              </div>
            </div>
          </button>
        ))}
      </div>
    </ListCard>
  );
}

/** The categories table's columns; the panel adds the actions column. */
const CATEGORY_COLUMNS: ConsoleColumn<PlatformCategory>[] = [
  {
    key: 'name',
    header: 'Category Name',
    cell: (row) => <span className="font-semibold text-slate-900">{row.display_name}</span>,
  },
  {
    key: 'code',
    header: 'Code',
    cell: (row) => <span className="text-3xs font-mono">{row.code}</span>,
  },
  {
    key: 'products',
    header: 'Products',
    cell: (row) => (
      <ToneBadge tone={row.product_count ? 'violet' : 'slate'}>
        {countOf(row.product_count, 'product')}
      </ToneBadge>
    ),
  },
  { key: 'order', header: 'Display Order', cell: (row) => String(row.display_order) },
];

export function CategoriesPanel() {
  const { data: categories = [], isLoading, isError, isFetching, refetch } = useCategories();
  const remove = useDeleteCategory();
  const [editing, setEditing] = useState<PlatformCategory | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<PlatformCategory | null>(null);

  const renderActions = (row: PlatformCategory) => (
    <RowActions
      label={row.display_name}
      onEdit={() => setEditing(row)}
      actions={[
        {
          label: 'Delete',
          icon: Trash2,
          destructive: true,
          hidden: row.product_count > 0,
          onSelect: () => setDeleting(row),
        },
      ]}
    />
  );
  const columns: ConsoleColumn<PlatformCategory>[] = [
    ...CATEGORY_COLUMNS,
    { key: 'actions', header: 'Actions', headerClassName: 'w-20', cell: renderActions },
  ];

  return (
    <ListCard
      toolbar={
        <>
          <p className="text-2xs text-slate-500">Group products in every school's store.</p>
          <Button
            className={cn(CONSOLE_PRIMARY_BUTTON, 'sm:ml-auto')}
            onClick={() => setEditing(null)}
          >
            <FolderTree aria-hidden /> Add category
          </Button>
        </>
      }
    >
      {isError && !categories.length ? (
        <LoadError what="categories" onRetry={() => refetch()} retrying={isFetching} />
      ) : (
        <ConsoleTable
          columns={columns}
          rows={categories}
          isLoading={isLoading}
          getRowKey={(row) => String(row.id)}
          emptyMessage="No categories yet"
          itemLabel="categories"
        />
      )}
      <InfoNote className="mt-4">
        A category with products cannot be deleted; move or delete its products first.
      </InfoNote>
      <CategoryDialog category={editing} onClose={() => setEditing(undefined)} />
      <DeleteConfirmationDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        itemName={deleting?.display_name ?? ''}
        title="Delete category"
        description={`Delete “${deleting?.display_name ?? ''}”? It disappears from every school's store.`}
        isDeleting={remove.isPending}
        onConfirm={() =>
          deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }
      />
    </ListCard>
  );
}
