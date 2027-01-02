/**
 * Store Catalog Screen - browse and configure products for a bulk order
 */

import { PRODUCT_KIND, type CatalogProduct } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { ShoppingCart } from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ProductImage } from '@/features/store/components/ProductImage';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { SearchBar } from '@/components/common/SearchBar';
import { ActiveFilters, useFilterSheet } from '@/components/filters';
import { formatCurrency, useCart, useCatalog } from '@/features/store';
import { StoreHeader } from '@/features/store/components/StoreHeader';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

/** A failed load is not an empty store. */
export default function StoreCatalogScreen() {
  const navigation = useNavigation<SharedStackNavigation>();

  const { data, isLoading, isError, refetch } = useCatalog();
  const { data: cartResponse } = useCart();

  const allProducts = useMemo(() => data?.data ?? [], [data]);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [status, setStatus] = useState('');

  const categoryOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const product of allProducts) {
      seen.set(product.category_code, product.category_name);
    }
    return [...seen]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [allProducts]);

  const filterSheet = useFilterSheet(
    [
      {
        name: 'category',
        label: 'Category',
        icon: '🏷️',
        type: 'multiselect',
        placeholder: 'All categories',
        value: categories,
        onChange: setCategories,
        options: categoryOptions,
      },
      {
        name: 'status',
        label: 'Status',
        icon: '✅',
        value: status,
        onChange: setStatus,
        options: [
          { value: 'ready', label: 'Ready to order' },
          { value: 'setup', label: 'Needs setup' },
        ],
      },
    ],
    'Filter products',
  );

  const products = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allProducts.filter(
      product =>
        (categories.length === 0 ||
          categories.includes(product.category_code)) &&
        (status === '' || (status === 'ready') === product.is_published) &&
        (query === '' ||
          product.name.toLowerCase().includes(query) ||
          product.category_name.toLowerCase().includes(query)),
    );
  }, [allProducts, categories, status, search]);
  const filtered = products.length !== allProducts.length;

  const cartCount = cartResponse?.data?.item_count ?? 0;

  const openProduct = (product: CatalogProduct) => {
    if (!product.is_published) {
      showToast('info', `Set up and publish ${product.name} first.`);
      navigation.navigate('StoreProductSetup', {
        productId: product.public_id,
      });
      return;
    }
    navigation.navigate('StoreOrder', { productId: product.public_id });
  };

  const renderProduct = ({ item }: { item: CatalogProduct }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => openProduct(item)}
      activeOpacity={0.8}
    >
      <View style={[styles.thumb, styles.thumbFallback]}>
        <ProductImage product={item} size={88} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        <Text style={styles.cardMeta}>{item.category_name}</Text>
        <Text style={styles.cardPrice}>
          {item.kind === PRODUCT_KIND.BOOK_SET
            ? 'Priced per class'
            : `${formatCurrency(item.price)} / ${item.unit_label}`}
        </Text>
        {!item.is_published && (
          <Text style={styles.setupRequired}>
            Not published · tap to set up
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color="#2563eb" />;
  } else if (isError && !data) {
    content = (
      <ErrorState
        message="Could not load the store"
        onRetry={() => void refetch()}
      />
    );
  } else if (products.length === 0 && filtered) {
    content = (
      <EmptyState
        icon={<ShoppingCart size={40} color="#9ca3af" />}
        message="No products match"
        subMessage="Try another search or clear the filters."
      />
    );
  } else if (products.length === 0) {
    content = (
      <EmptyState
        icon={<ShoppingCart size={40} color="#9ca3af" />}
        message="No products available"
        subMessage="No store products have been enabled for your school yet."
      />
    );
  } else {
    content = (
      <FlatList
        data={products}
        keyExtractor={item => item.public_id}
        renderItem={renderProduct}
        contentContainerStyle={styles.list}
      />
    );
  }

  return (
    <View style={layoutStyles.container}>
      <StoreHeader
        title="Store"
        right={
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('StoreCart')}
              accessibilityLabel="Cart"
            >
              <View>
                <ShoppingCart size={22} color="#fff" />
                {cartCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{cartCount}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          </View>
        }
      />

      {allProducts.length > 0 && (
        <>
          <SearchBar
            value={search}
            onSearch={setSearch}
            placeholder="Search products..."
            showFilter
            onFilterPress={filterSheet.open}
            activeFilterCount={filterSheet.count}
          />
          {filterSheet.active.length > 0 && (
            <ActiveFilters
              filters={filterSheet.active.map(item => ({
                ...item,
                value: item.key,
              }))}
              onRemove={filterSheet.clear}
              onClearAll={filterSheet.clearAll}
            />
          )}
        </>
      )}
      {filterSheet.sheet}

      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  list: { padding: 16, gap: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  thumb: { width: 88, height: 88 },
  thumbFallback: {
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardBody: { flex: 1, padding: 12, justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  cardMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  cardPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 6,
  },
  setupRequired: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
    marginTop: 4,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
