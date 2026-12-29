import { useSearchParams } from 'react-router-dom';
import { FolderTree, IdCard, Package, ShoppingBag, Upload } from 'lucide-react';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ConsoleHeader, ConsoleTabList, type ConsoleTab } from '../components/console';
import { CategoriesPanel, DesignsPanel, ProductsPanel } from '../components/catalog/catalog-panels';
import { DesignRequestsPanel } from '../components/catalog/design-requests-panel';

const TABS: ConsoleTab[] = [
  { value: 'products', label: 'Products', icon: Package },
  { value: 'designs', label: 'ID card designs', icon: IdCard },
  { value: 'uploads', label: 'School uploads', icon: Upload },
  { value: 'categories', label: 'Categories', icon: FolderTree },
];

/**
 * Products, ID card designs, schools' own uploads and categories on one page (replaces
 * the Django catalog manager).
 */
export default function StoreCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab') ?? 'products';
  const tab = TABS.some((item) => item.value === requested) ? requested : 'products';

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
          title="Catalog & ID Cards"
          icon={ShoppingBag}
          description="What every school can order. Changes reach all schools' stores."
        />
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}
      >
        <ConsoleTabList tabs={TABS} className="mb-4" />
        <TabsContent value="products" className="mt-0">
          <ProductsPanel />
        </TabsContent>
        <TabsContent value="designs" className="mt-0">
          <DesignsPanel />
        </TabsContent>
        <TabsContent value="uploads" className="mt-0">
          <DesignRequestsPanel />
        </TabsContent>
        <TabsContent value="categories" className="mt-0">
          <CategoriesPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
