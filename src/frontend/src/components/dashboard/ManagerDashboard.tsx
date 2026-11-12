'use client';

import React from 'react';
import { OwnerDashboard } from './OwnerDashboard';
import { QuickActionItem } from './QuickActionPanel';
import { Plus, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerDashboard() {
  const t = useTranslations('Dashboard');

  const managerQuickActions: QuickActionItem[] = [
    { label: t('newStaff'), href: '/staff?action=new', bgClass: 'bg-[#d9f99d] hover:bg-[#bef264] text-[#171717] dark:bg-[#d9f99d] dark:text-[#171717] dark:hover:bg-[#bef264]', icon: Plus },
    { label: t('addRoom'), href: '/rooms?action=new', bgClass: 'bg-[#e6f7b1] hover:bg-[#d9f99d] text-[#171717] dark:bg-[#e6f7b1]/15 dark:text-foreground dark:hover:bg-[#e6f7b1]/25 dark:border dark:border-[#e6f7b1]/30', icon: Plus },
    { label: t('newReservations'), href: '/reservations?action=new', bgClass: 'bg-[#f3fbd6] hover:bg-[#e6f7b1] text-[#171717] dark:bg-[#f3fbd6]/10 dark:text-foreground dark:hover:bg-[#f3fbd6]/20 dark:border dark:border-[#f3fbd6]/20', icon: Plus },
    { label: t('viewAuditLogs'), href: '/audit', bgClass: 'bg-[#f9fde8] hover:bg-[#f3fbd6] text-[#171717] dark:bg-[#f9fde8]/10 dark:text-foreground dark:hover:bg-[#f9fde8]/20 dark:border dark:border-[#f9fde8]/15', icon: Eye },
    { label: t('housekeepingTask'), href: '/housekeeping?action=new', bgClass: 'bg-[#fbfef1] hover:bg-[#f9fde8] text-[#171717] dark:bg-[#fbfef1]/5 dark:text-foreground dark:hover:bg-[#fbfef1]/15 dark:border dark:border-[#fbfef1]/10', icon: Plus },
  ];

  return <OwnerDashboard quickActions={managerQuickActions} />;
}
