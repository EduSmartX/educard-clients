/**
 * The store catalog: products, ID card designs and categories (view only; the editors are
 * on the web console) and the ID card artwork schools upload, which EduCard moves through
 * its stages here too. The same lists and filters as the web console's catalog page.
 */

import {
  API_ENDPOINTS,
  PRODUCT_KIND,
  QueryKeys,
  countOf,
  formatNumber,
  type PlatformCategory,
  type PlatformDesignRow,
  type PlatformProductRow,
} from '@educard/shared';
import {
  AlertTriangle,
  CheckCircle2,
  FolderTree,
  IdCard,
  Info,
  Package,
} from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { SearchBar } from '@/components/common';
import { ActiveFilters, FilterBar, useFilterSheet } from '@/components/filters';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { getMediaUrl } from '@/constants/config';
import {
  PillTabs,
  PlatformDetailScreen,
  TONE_COLORS,
  ToneBadge,
  useCatalogMeta,
  useCategories,
  useDesigns,
  useProducts,
  type FilterChip,
  type PillTab,
} from '@/features/platform';
import {
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { DesignRequestsTab } from '@/features/platform/components/DesignRequestsTab';
import { formatCurrency } from '@/features/store';
import { CardPreviewImage } from '@/features/store/components/CardPreviewImage';
import { storeKeys } from '@/features/store/hooks/use-store';

const STORE = API_ENDPOINTS.PLATFORM.STORE;

type Tab = 'products' | 'designs' | 'uploads' | 'categories';

const TABS: PillTab<Tab>[] = [
  { value: 'products', label: 'Products' },
  { value: 'designs', label: 'Designs' },
  { value: 'uploads', label: 'Uploads' },
  { value: 'categories', label: 'Categories' },
];

const DESIGN_CHIPS: FilterChip[] = [
  { value: '', label: 'Any design status' },
  { value: 'true', label: 'ID cards without a design' },
];

const OWNER_CHIPS: FilterChip[] = [
  { value: '', label: 'All designs' },
  { value: 'library', label: 'EduCard library only' },
];

/** The parts of a query result a tab reads. */
interface TabQuery<T> {
  data?: T[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<unknown>;
}

/** Loading, failed and empty handled once; otherwise the rows. */
function TabBody<T>({
  query,
  what,
  empty,
  children,
}: Readonly<{
  query: TabQuery<T>;
  what: string;
  empty: ReactNode;
  children: (rows: T[]) => ReactNode;
}>) {
  if (query.isLoading) {
    return <LoadingState color={PLATFORM_PRIMARY} />;
  }
  if (query.isError && !query.data) {
    return (
      <ErrorState
        message={`Could not load ${what}`}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data?.length) {
    return <>{empty}</>;
  }
  return <>{children(query.data)}</>;
}

/** A product picture, or a placeholder when there is none (or it fails). */
function Picture({
  url,
  style,
}: Readonly<{ url: string | undefined; style: object }>) {
  // The URI that failed; a replacement URI (after a refresh) is tried again.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const uri = getMediaUrl(url);
  if (!uri || uri === failedUri) {
    return (
      <View style={[style, styles.placeholder]}>
        <Package size={26} color="#cbd5e1" />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="contain"
      onError={() => setFailedUri(uri)}
    />
  );
}

// Products ------------------------------------------------------------------------

/** ID card products: the design schools preview, or a warning that there is none. */
function DesignStatus({ product }: Readonly<{ product: PlatformProductRow }>) {
  const tone = product.design ? TONE_COLORS.emerald : TONE_COLORS.amber;
  const Icon = product.design ? CheckCircle2 : AlertTriangle;
  return (
    <View
      style={[
        styles.designStatus,
        { backgroundColor: tone.bg, borderColor: tone.border },
      ]}
    >
      <Icon size={13} color={tone.text} />
      <Text
        style={[styles.designStatusText, { color: tone.text }]}
        numberOfLines={1}
      >
        {product.design
          ? `Design: ${product.design.name}`
          : 'No design: schools can’t preview it'}
      </Text>
    </View>
  );
}

function ProductCard({ product }: Readonly<{ product: PlatformProductRow }>) {
  const pictures = product.image_urls?.length
    ? product.image_urls
    : [product.image_url].filter(Boolean);
  const schools = product.published_schools;
  return (
    <View style={platformStyles.card}>
      <View style={styles.productTop}>
        <View>
          <Picture url={pictures[0]} style={styles.productImage} />
          {pictures.length > 1 ? (
            <Text style={styles.pictureCount}>{pictures.length} photos</Text>
          ) : null}
        </View>
        <View style={[platformStyles.cardBody, styles.productBody]}>
          <Text style={platformStyles.title} numberOfLines={2}>
            {product.display_name}
          </Text>
          <View style={platformStyles.badges}>
            <ToneBadge
              tone={product.is_available ? 'emerald' : 'slate'}
              label={product.is_available ? 'Available' : 'Hidden'}
            />
            <ToneBadge tone="violet" label={product.category.display_name} />
            <ToneBadge label={product.kind_label} />
            {product.owner ? (
              <ToneBadge tone="blue" label={`${product.owner.name} only`} />
            ) : null}
          </View>
          <Text style={styles.price}>
            {formatCurrency(product.default_price)}
            <Text style={platformStyles.meta}> / {product.unit_label}</Text>
          </Text>
          <Text style={platformStyles.meta}>
            Published in {formatNumber(schools)} school
            {schools === 1 ? '' : 's'}
          </Text>
        </View>
      </View>
      {product.kind === PRODUCT_KIND.ID_CARD ? (
        <DesignStatus product={product} />
      ) : null}
    </View>
  );
}

function ProductsTab() {
  const { data: meta } = useCatalogMeta();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState('');
  const [needsDesign, setNeedsDesign] = useState('');
  const query = useProducts({
    category,
    kind,
    search,
    needs_design: needsDesign || undefined,
  });

  const categoryChips: FilterChip[] = [
    { value: '', label: 'All categories' },
    ...(meta?.categories ?? []).map(item => ({
      value: item.public_id,
      label: item.display_name,
    })),
  ];
  const kindChips: FilterChip[] = [
    { value: '', label: 'All types' },
    ...(meta?.kinds ?? []),
  ];
  const filters = useFilterSheet(
    [
      {
        name: 'category',
        label: 'Category',
        icon: '🗂️',
        value: category,
        onChange: setCategory,
        options: categoryChips,
      },
      {
        name: 'kind',
        label: 'Type',
        icon: '🏷️',
        value: kind,
        onChange: setKind,
        options: kindChips,
      },
      {
        name: 'design',
        label: 'Design',
        icon: '🎨',
        value: needsDesign,
        onChange: setNeedsDesign,
        options: DESIGN_CHIPS,
      },
    ],
    'Filter products',
  );

  return (
    <>
      <SearchBar
        value={search}
        onSearch={setSearch}
        placeholder="Product name or category"
        showFilter
        onFilterPress={filters.open}
        activeFilterCount={filters.count}
      />
      {filters.count > 0 ? (
        <ActiveFilters
          filters={filters.active.map(item => ({ ...item, value: item.key }))}
          onRemove={filters.clear}
          onClearAll={filters.clearAll}
        />
      ) : null}
      {filters.sheet}
      <TabBody
        query={query}
        what="products"
        empty={
          <EmptyState
            icon={<Package size={40} color="#cbd5e1" />}
            message="No products found"
            subMessage="Try another filter."
          />
        }
      >
        {rows => (
          <>
            <Text style={styles.count}>{countOf(rows.length, 'product')}</Text>
            {rows.map(product => (
              <ProductCard key={product.public_id} product={product} />
            ))}
          </>
        )}
      </TabBody>
    </>
  );
}

// Designs -------------------------------------------------------------------------

/** The landscape width leaves out the screen padding (16 × 2) and the art panel's (14 × 2). */
function DesignCard({ design }: Readonly<{ design: PlatformDesignRow }>) {
  const portrait = design.orientation === 'portrait';
  const landscapeWidth = useWindowDimensions().width - 60;
  return (
    <View style={[platformStyles.card, styles.designCard]}>
      <View style={styles.designArt}>
        {/* The front as it prints, rendered by the server (as on the web). */}
        <CardPreviewImage
          path={STORE.DESIGN_RENDER(design.public_id, 'front')}
          orientation={portrait ? 'portrait' : 'landscape'}
          width={portrait ? 240 : landscapeWidth}
        />
      </View>
      <View style={styles.designBody}>
        <View style={platformStyles.cardTop}>
          <Text
            style={[platformStyles.title, platformStyles.cardBody]}
            numberOfLines={1}
          >
            {design.name}
          </Text>
          <ToneBadge
            tone={design.is_active ? 'emerald' : 'slate'}
            label={design.is_active ? 'Active' : 'Hidden'}
          />
        </View>
        <View style={platformStyles.badges}>
          <ToneBadge
            tone={design.owner ? 'blue' : 'violet'}
            label={design.owner || 'EduCard library'}
          />
          {design.product ? (
            <ToneBadge tone="teal" label={design.product} />
          ) : null}
          <ToneBadge label={portrait ? 'Portrait' : 'Landscape'} />
        </View>
      </View>
    </View>
  );
}

function DesignsTab() {
  const [owner, setOwner] = useState('');
  const query = useDesigns({ owner });
  const filters = useFilterSheet(
    [
      {
        name: 'owner',
        label: 'Show',
        icon: '👁️',
        value: owner,
        onChange: setOwner,
        options: OWNER_CHIPS,
      },
    ],
    'Filter designs',
  );
  return (
    <>
      <FilterBar
        active={filters.active}
        onPress={filters.open}
        onRemove={filters.clear}
      />
      {filters.sheet}
      <TabBody
        query={query}
        what="designs"
        empty={
          <EmptyState
            icon={<IdCard size={40} color="#cbd5e1" />}
            message="No designs yet"
          />
        }
      >
        {rows => (
          <>
            <Text style={styles.count}>{countOf(rows.length, 'design')}</Text>
            {rows.map(design => (
              <DesignCard key={design.public_id} design={design} />
            ))}
          </>
        )}
      </TabBody>
    </>
  );
}

// Categories ----------------------------------------------------------------------

function CategoryCard({ category }: Readonly<{ category: PlatformCategory }>) {
  return (
    <View style={platformStyles.card}>
      <View style={platformStyles.cardTop}>
        <View style={styles.categoryIcon}>
          <FolderTree size={18} color={TONE_COLORS.violet.text} />
        </View>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {category.display_name}
          </Text>
          <Text style={styles.code}>{category.code}</Text>
        </View>
        <ToneBadge
          tone={category.product_count ? 'violet' : 'slate'}
          label={countOf(category.product_count, 'product')}
        />
      </View>
      {category.description ? (
        <Text style={platformStyles.meta}>{category.description}</Text>
      ) : null}
      <Text style={platformStyles.meta}>
        Display order {category.display_order}
      </Text>
    </View>
  );
}

function CategoriesTab() {
  const query = useCategories();
  return (
    <>
      <Text style={platformStyles.meta}>
        Group products in every school’s store.
      </Text>
      <TabBody
        query={query}
        what="categories"
        empty={
          <EmptyState
            icon={<FolderTree size={40} color="#cbd5e1" />}
            message="No categories yet"
          />
        }
      >
        {rows => rows.map(row => <CategoryCard key={row.id} category={row} />)}
      </TabBody>
    </>
  );
}

// Screen --------------------------------------------------------------------------

/** Every store query key starts with this (catalog meta, categories, products...). */
const STORE_KEY = QueryKeys.PLATFORM.CATALOG_META.slice(0, 2);
/** The design previews' images (see CardPreviewImage). */
const CARD_PREVIEW_KEY = [...storeKeys.all, 'card-preview'];

export default function PlatformCatalogScreen() {
  const [tab, setTab] = useState<Tab>('products');
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // Pull to refresh reloads what the open tab shows (only catalog lists are mounted).
  // Design previews (CardPreviewImage) live under their own key and reload too.
  const refresh = () => {
    setRefreshing(true);
    void Promise.all([
      queryClient.refetchQueries({ queryKey: STORE_KEY, type: 'active' }),
      queryClient.refetchQueries({
        queryKey: CARD_PREVIEW_KEY,
        type: 'active',
      }),
    ]).finally(() => setRefreshing(false));
  };

  return (
    <PlatformDetailScreen
      title="Store catalog"
      subtitle="What schools can order"
      isLoading={false}
      notFound={false}
      notFoundMessage=""
      isRefetching={refreshing}
      onRefresh={refresh}
    >
      <PillTabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'uploads' ? null : (
        <View style={styles.viewOnly}>
          <Info size={15} color={TONE_COLORS.blue.text} />
          <Text style={styles.viewOnlyText}>
            View only. Add or change products, designs and categories on the web
            console.
          </Text>
        </View>
      )}
      {tab === 'products' ? <ProductsTab /> : null}
      {tab === 'designs' ? <DesignsTab /> : null}
      {tab === 'uploads' ? <DesignRequestsTab /> : null}
      {tab === 'categories' ? <CategoriesTab /> : null}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  viewOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TONE_COLORS.blue.border,
    backgroundColor: TONE_COLORS.blue.bg,
  },
  viewOnlyText: { flex: 1, fontSize: 12, color: TONE_COLORS.blue.text },
  count: { fontSize: 13, color: '#64748b' },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f7ff',
  },
  productTop: { flexDirection: 'row', gap: 12 },
  productImage: {
    width: 92,
    height: 92,
    borderRadius: 10,
    backgroundColor: '#f8f7ff',
  },
  pictureCount: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
  productBody: { gap: 6 },
  price: { fontSize: 15, fontWeight: '800', color: PLATFORM_PRIMARY },
  designStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  designStatusText: { flex: 1, fontSize: 12, fontWeight: '600' },
  designCard: { padding: 0, overflow: 'hidden' },
  designArt: {
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#f8f7ff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  designBody: { padding: 14, gap: 8 },
  categoryIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TONE_COLORS.violet.bg,
  },
  code: { fontSize: 12, color: '#64748b', fontFamily: 'monospace' },
});
