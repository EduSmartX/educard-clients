/**
 * The school's complaints and orders, as tabs on its overview page (local paging).
 */
import { useState } from 'react';
import { FeedbackTable } from '../feedback/feedback-table';
import { OrdersTable } from '../orders/orders-table';
import { usePlatformFeedback, usePlatformOrders } from '../../hooks';

const PAGE_SIZE = 25;

function usePaging() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  return {
    page,
    pageSize,
    setPage,
    setPageSize: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
  };
}

export function OrganizationFeedbackTab({ organizationId }: Readonly<{ organizationId: string }>) {
  const paging = usePaging();
  const { data, isLoading } = usePlatformFeedback({
    organization: organizationId,
    page: paging.page,
    page_size: paging.pageSize,
  });
  return (
    <FeedbackTable
      rows={data?.data ?? []}
      isLoading={isLoading}
      pagination={data?.pagination}
      onPageChange={paging.setPage}
      onPageSizeChange={paging.setPageSize}
      showSchool={false}
    />
  );
}

export function OrganizationOrdersTab({ organizationId }: Readonly<{ organizationId: string }>) {
  const paging = usePaging();
  const { data, isLoading } = usePlatformOrders({
    organization: organizationId,
    page: paging.page,
    page_size: paging.pageSize,
  });
  return (
    <OrdersTable
      rows={data?.data ?? []}
      isLoading={isLoading}
      pagination={data?.pagination}
      onPageChange={paging.setPage}
      onPageSizeChange={paging.setPageSize}
      showSchool={false}
    />
  );
}
