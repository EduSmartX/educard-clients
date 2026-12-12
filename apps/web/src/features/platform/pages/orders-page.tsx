import { Package } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { useRole } from '@/hooks/use-role';
import { ConsoleHeader, ConsoleTabList, ListCard, SearchField } from '../components/console';
import { OrdersTable } from '../components/orders/orders-table';
import { useListFilters, useOrderTabs, usePlatformOrders } from '../hooks';

const FILTER_DEFAULTS = { status: '' };
// Radix tabs need a non-empty value; "All" has an empty status.
const ALL = '__all__';

/** Every school's store orders (agents: their own schools, read-only). */
export default function PlatformOrdersPage() {
  const { isEducardAdmin } = useRole();
  const list = useListFilters(FILTER_DEFAULTS, 10);
  const { data, isLoading, isFetching } = usePlatformOrders(list.params);
  const { data: tabs = [] } = useOrderTabs();

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Orders & Shipments"
        icon={Package}
        description={
          isEducardAdmin
            ? 'Review orders, send ID card proofs, print and ship.'
            : "Follow your schools' orders and deliveries."
        }
      />

      <Tabs
        value={list.filters.status || ALL}
        onValueChange={(value) => list.setFilter('status', value === ALL ? '' : value)}
      >
        <ConsoleTabList
          className="mb-4"
          tabs={tabs.map((tab) => ({
            value: tab.value || ALL,
            label: tab.label,
            count: tab.count,
          }))}
        />
      </Tabs>

      <ListCard
        toolbar={
          <SearchField
            placeholder="Search order number or school..."
            defaultValue={list.search}
            onSearch={list.onSearch}
          />
        }
      >
        <OrdersTable
          rows={data?.data ?? []}
          isLoading={isLoading || (isFetching && !data)}
          pagination={data?.pagination}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </ListCard>
    </div>
  );
}
