import React from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CalendarCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TableColumn<T> {
  header: string;
  accessorKey?: keyof T | string;
  cell?: (item: T) => React.ReactNode;
  className?: string;
}

export interface OperationsQueueTableProps<T> {
  title: string;
  viewAllHref?: string;
  data?: T[];
  columns: TableColumn<T>[];
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function OperationsQueueTable<T extends { id: string | number }>({
  title,
  viewAllHref,
  data = [],
  columns,
  isLoading = false,
  emptyMessage = 'No pending operations scheduled for today.',
  className,
}: OperationsQueueTableProps<T>) {
  const hasData = data && data.length > 0;

  return (
    <Card
      className={cn(
        'bg-card rounded-(--radius-large,24px) border border-border shadow-(--shadow-card-shadow) p-5 sm:p-6 w-full flex flex-col justify-between h-[395px]',
        className
      )}
    >
      <CardHeader className="p-0 pb-4 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
          {title}
        </CardTitle>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-xs font-semibold text-primary hover:underline hover:text-primary/80 transition-colors"
          >
            View All →
          </Link>
        )}
      </CardHeader>

      <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full justify-center">
        {isLoading ? (
          <div className="space-y-2 p-2">
            <div className="w-full h-8 bg-muted animate-pulse rounded-md" />
            <div className="w-full h-8 bg-muted animate-pulse rounded-md" />
            <div className="w-full h-8 bg-muted animate-pulse rounded-md" />
          </div>
        ) : hasData ? (
          <div className="flex-1 overflow-y-auto w-full pr-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  {columns.map((col, idx) => (
                    <TableHead
                      key={idx}
                      className={cn(
                        'text-xs font-medium text-muted-foreground tracking-normal py-2.5',
                        col.className
                      )}
                    >
                      {col.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="font-normal text-foreground">
                {data.map((item) => (
                  <TableRow key={item.id} className="border-border/60 hover:bg-muted/40 transition-colors">
                    {columns.map((col, idx) => (
                      <TableCell key={idx} className={cn('py-3 text-xs font-normal text-foreground', col.className)}>
                        {col.cell
                          ? col.cell(item)
                          : (item[col.accessorKey as keyof T] as unknown as React.ReactNode)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          /* Production Empty State when queue data is empty */
          <div className="flex flex-col items-center justify-center h-full text-center py-10 space-y-2">
            <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
              <CalendarCheck className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-[#171717] dark:text-foreground">
              No Pending Operations
            </p>
            <p className="text-xs text-[#737373] dark:text-muted-foreground max-w-[250px] leading-relaxed">
              {emptyMessage}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
