'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Plus, FileText, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface QuickActionItem {
  label: string;
  href: string;
  bgClass?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface QuickActionPanelProps {
  title?: string;
  actions?: QuickActionItem[];
  className?: string;
}

export function QuickActionPanel({
  title,
  actions,
  className,
}: QuickActionPanelProps) {
  const t = useTranslations('Dashboard');
  const panelTitle = title || t('quickActions');

  const defaultActions: QuickActionItem[] = [
    { label: t('newStaff'), href: '/staff?action=new', bgClass: 'bg-[#d9f99d] hover:bg-[#bef264] text-[#171717] dark:bg-[#d9f99d] dark:text-[#171717] dark:hover:bg-[#bef264]', icon: Plus },
    { label: t('issuedInvoices'), href: '/billing', bgClass: 'bg-[#e6f7b1] hover:bg-[#d9f99d] text-[#171717] dark:bg-[#e6f7b1]/15 dark:text-foreground dark:hover:bg-[#e6f7b1]/25 dark:border dark:border-[#e6f7b1]/30', icon: Plus },
    { label: t('unbilledFolios'), href: '/billing?filter=unbilled', bgClass: 'bg-[#f3fbd6] hover:bg-[#e6f7b1] text-[#171717] dark:bg-[#f3fbd6]/10 dark:text-foreground dark:hover:bg-[#f3fbd6]/20 dark:border dark:border-[#f3fbd6]/20', icon: FileText },
    { label: t('addRoom'), href: '/rooms?action=new', bgClass: 'bg-[#f9fde8] hover:bg-[#f3fbd6] text-[#171717] dark:bg-[#f9fde8]/10 dark:text-foreground dark:hover:bg-[#f9fde8]/20 dark:border dark:border-[#f9fde8]/15', icon: Plus },
    { label: t('viewAuditLogs'), href: '/audit', bgClass: 'bg-[#fbfef1] hover:bg-[#f9fde8] text-[#171717] dark:bg-[#fbfef1]/5 dark:text-foreground dark:hover:bg-[#fbfef1]/15 dark:border dark:border-[#fbfef1]/10', icon: Eye },
  ];

  const actionList = actions || defaultActions;

  return (
    <Card
      className={cn(
        'bg-card rounded-[24px] border border-border/50 shadow-sm p-6 w-full flex flex-col justify-start h-[340px]',
        className
      )}
    >
      <CardHeader className="p-0 pb-3 shrink-0">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">
          {panelTitle}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex flex-col flex-1 min-h-0 w-full overflow-y-auto space-y-2.5 pt-0.5 pr-1 scrollbar-hide">
        {actionList.map((action, idx) => {
          const Icon = action.icon || Plus;
          return (
            <Button
              key={idx}
              asChild
              variant="ghost"
              className={cn(
                'w-full h-10 justify-center px-4 rounded-full text-xs sm:text-sm font-normal border-0 transition-all duration-150 hover:scale-[1.01] shrink-0',
                action.bgClass || 'bg-[#d9f99d] hover:bg-[#bef264] text-[#171717]'
              )}
            >
              <Link href={action.href} className="flex items-center justify-center gap-2">
                <Icon className="w-4 h-4 text-current" />
                <span className="font-normal text-xs sm:text-sm">{action.label}</span>
              </Link>
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}
