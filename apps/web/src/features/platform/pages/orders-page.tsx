import { Package } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { CONSOLE_CARD, ConsoleHeader, ConsoleTabList, SearchField } from '../components/console';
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
  const onSearch = useDebouncedCallback((value: string) => list.setSearch(value), 350);

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
          title="Orders & Shipments"
          icon={Package}
          description={
            isEducardAdmin
              ? 'Review orders, send ID card proofs, print and ship.'
              : "Follow your schools' orders and deliveries."
          }
        />
      </div>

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

      <section className={cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4')}>
        <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:flex-wrap sm:items-center">
          <SearchField
            placeholder="Search order number or school..."
            defaultValue={list.search}
            onSearch={(value) => onSearch.schedule(value)}
          />
        </div>
        <OrdersTable
          rows={data?.data ?? []}
          isLoading={isLoading || (isFetching && !data)}
          pagination={data?.pagination}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </section>
    </div>
  );
}
