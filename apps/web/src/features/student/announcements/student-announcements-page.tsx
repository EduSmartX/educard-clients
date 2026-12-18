import { Megaphone } from 'lucide-react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ResourceFilter } from '@/components/filters/resource-filter';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader } from '@/components/common';
import { ROUTES } from '@/constants/app-config';
import { formatDate, type StudentAnnouncementListItem } from '@educard/shared';
import { AnnouncementsPagination } from '@/features/announcements/components/announcements-pagination';
import { RECIPIENT_FILTER_FIELDS } from '@/features/announcements/constants/filter-fields';
import { useAnnouncementFilters } from '@/features/announcements/hooks/use-announcement-filters';
import { DELIVERY_METHOD_LABELS } from '@/features/announcements/types';
import { useStudentAnnouncements } from './hooks';

const detailPath = (publicId: string) =>
  generatePath(ROUTES.STUDENT.ANNOUNCEMENT_DETAIL, { id: publicId });

export default function StudentAnnouncementsPage() {
  const navigate = useNavigate();
  const { filters, applyFilters, resetFilters, hasActiveFilters, queryFilters, setPage } =
    useAnnouncementFilters();

  const { data, isLoading } = useStudentAnnouncements(queryFilters);
  const announcements = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Updates from your school 📢"
        icon={Megaphone}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4">
            <ResourceFilter
              fields={RECIPIENT_FILTER_FIELDS}
              defaultValues={filters}
              onFilter={applyFilters}
              onReset={resetFilters}
            />
          </div>

          {(() => {
            if (isLoading) {
              return (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              );
            }

            if (announcements.length === 0) {
              return (
                <p className="py-8 text-center text-sm text-slate-500">
                  {hasActiveFilters
                    ? 'No announcements match your filters.'
                    : 'No announcements yet.'}
                </p>
              );
            }

            return (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Delivery Type</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {announcements.map((item: StudentAnnouncementListItem) => (
                      <TableRow
                        key={item.public_id}
                        className="cursor-pointer"
                        onClick={() => navigate(detailPath(item.public_id))}
                      >
                        <TableCell className="font-medium text-slate-800">
                          {item.subject}
                          {item.event_name ? (
                            <span className="block text-xs text-slate-500">{item.event_name}</span>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          {DELIVERY_METHOD_LABELS[item.delivery_methods] ?? '—'}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatDate(item.sent_at ?? item.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              to={detailPath(item.public_id)}
                              onClick={(event) => event.stopPropagation()}
                            >
                              View
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            );
          })()}

          {pagination ? (
            <AnnouncementsPagination pagination={pagination} onPageChange={setPage} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
