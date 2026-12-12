import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import type { SchoolResource } from '../../api';
import { useSchoolData } from '../../hooks';
import { ConsoleTable, SearchField, type ConsoleColumn } from '../console';

const PAGE_SIZE = 25;
const SEARCH_DEBOUNCE_MS = 350;

interface SchoolDataTableProps<T> {
  organizationId: string;
  resource: SchoolResource;
  columns: ConsoleColumn<T>[];
  searchPlaceholder: string;
  emptyMessage: string;
  /** Plural noun for the footer: "teachers", "students". */
  itemLabel?: string;
}

/** One school's teachers / classes / subjects / students, searchable and paged. */
export function SchoolDataTable<T extends { public_id: string }>({
  organizationId,
  resource,
  columns,
  searchPlaceholder,
  emptyMessage,
  itemLabel,
}: Readonly<SchoolDataTableProps<T>>) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const onSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, SEARCH_DEBOUNCE_MS);

  const { data, isLoading } = useSchoolData<T>(resource, {
    organization: organizationId,
    search,
    page,
    page_size: pageSize,
  });

  return (
    <>
      <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          placeholder={searchPlaceholder}
          onSearch={(value) => onSearch.schedule(value)}
          className="sm:w-[300px]"
        />
        <p className="text-2xs inline-flex items-center gap-1.5 rounded-[6px] border border-[#e9ddff] bg-[#f8f7ff] px-2.5 py-1.5 text-violet-800">
          <Lock className="h-3 w-3" aria-hidden />
          Contact details are masked for privacy
        </p>
      </div>
      <ConsoleTable
        columns={columns}
        rows={data?.data ?? []}
        isLoading={isLoading}
        getRowKey={(row) => row.public_id}
        emptyMessage={emptyMessage}
        itemLabel={itemLabel}
        pagination={data?.pagination}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </>
  );
}
