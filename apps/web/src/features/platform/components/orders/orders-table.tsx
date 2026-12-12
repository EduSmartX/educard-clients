import { generatePath, useNavigate } from 'react-router-dom';
import type { PlatformOrderRow } from '@educard/shared';
import type { PaginationInfo } from '@/components/ui/data-table';
import { ROUTES } from '@/constants/app-config';
import { ConsoleTable, PillBadge, type ConsoleColumn } from '../console';
import { useLocalList, usePlatformOrders } from '../../hooks';
import { formatCurrency, formatDate } from '../../utils/platform-format';

function buildColumns(showSchool: boolean): ConsoleColumn<PlatformOrderRow>[] {
  return [
    {
      key: 'order',
      header: 'Order',
      cell: (row) => (
        <div className="min-w-[150px]">
          <p className="font-mono font-semibold text-slate-900">{row.order_number}</p>
          <p className="text-3xs text-slate-500">
            {row.line_count} line{row.line_count === 1 ? '' : 's'} · {row.placed_by || '—'}
          </p>
        </div>
      ),
    },
    ...(showSchool
      ? [
          {
            key: 'school',
            header: 'School',
            cell: (row: PlatformOrderRow) => row.organization.name,
          },
        ]
      : []),
    { key: 'placed', header: 'Placed', cell: (row) => formatDate(row.placed_at) },
    {
      key: 'amount',
      header: 'Amount',
      cell: (row) => (
        <span className="font-semibold text-slate-900">{formatCurrency(row.total_amount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => <PillBadge label={row.status_label} style={row.status_pill} />,
    },
    {
      key: 'proofs',
      header: 'ID card proofs',
      cell: (row) =>
        row.proofs.length ? (
          <div className="flex flex-wrap gap-1">
            {row.proofs.map((proof) => (
              <PillBadge
                key={proof.label}
                label={`${proof.count} · ${proof.label}`}
                style={proof.style}
              />
            ))}
          </div>
        ) : (
          <span className="text-3xs text-slate-400">No ID cards</span>
        ),
    },
  ];
}

interface OrdersTableProps {
  rows: PlatformOrderRow[];
  isLoading: boolean;
  pagination?: PaginationInfo;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  showSchool?: boolean;
}

export function OrdersTable({
  rows,
  isLoading,
  pagination,
  onPageChange,
  onPageSizeChange,
  showSchool = true,
}: Readonly<OrdersTableProps>) {
  const navigate = useNavigate();
  return (
    <ConsoleTable
      columns={buildColumns(showSchool)}
      rows={rows}
      isLoading={isLoading}
      getRowKey={(row) => row.public_id}
      onRowClick={(row) => navigate(generatePath(ROUTES.PLATFORM.ORDER, { id: row.public_id }))}
      emptyMessage="No orders here yet"
      itemLabel="orders"
      pagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}

/** One school's orders, as a tab on its page (local paging). */
export function OrganizationOrdersTab({ organizationId }: Readonly<{ organizationId: string }>) {
  const list = useLocalList();
  const { data, isLoading } = usePlatformOrders({
    organization: organizationId,
    page: list.page,
    page_size: list.pageSize,
  });
  return (
    <OrdersTable
      rows={data?.data ?? []}
      isLoading={isLoading}
      pagination={data?.pagination}
      onPageChange={list.setPage}
      onPageSizeChange={list.setPageSize}
      showSchool={false}
    />
  );
}
