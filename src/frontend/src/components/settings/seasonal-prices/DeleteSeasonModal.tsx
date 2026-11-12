'use client'

import React from 'react'
import { SeasonalPrice } from '@/types/pricing'
import { useDeleteSeasonalPriceMutation } from '@/hooks/pricing/useSeasonalPrices'
import { useRoomTypesQuery } from '@/hooks/rooms/useRoomTypes'
import { useToastStore } from '@/store/toast.store'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { TriangleAlert, AlertCircle } from 'lucide-react'

import { useLocale, useTranslations } from 'next-intl'
import { formatApiError, formatDate, formatRoomType, formatCurrency } from '@/lib/i18n/formatters'

interface DeleteSeasonModalProps {
  isOpen: boolean
  onClose: () => void
  price: SeasonalPrice | null
}

export function DeleteSeasonModal({
  isOpen,
  onClose,
  price,
}: DeleteSeasonModalProps) {
  const locale = useLocale()
  const tSeasonal = useTranslations('SeasonalPricing')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const deleteMutation = useDeleteSeasonalPriceMutation()
  const addToast = useToastStore((state) => state.addToast)

  const { data: roomTypesData } = useRoomTypesQuery({ includeInactive: true })

  const roomTypeName = React.useMemo(() => {
    if (!price) return ''
    if (price.roomType?.name) return price.roomType.name
    if (price.roomTypeId && roomTypesData?.data) {
      const match = roomTypesData.data.find((rt) => rt.id === price.roomTypeId)
      if (match) return match.name
    }
    if (price.type) {
      return typeof price.type === 'object' ? price.type.name : formatRoomType(price.type, tEnums)
    }
    return tSeasonal('allRoomTypes')
  }, [price, roomTypesData, tEnums, tSeasonal])

  if (!price) return null

  const handleDelete = () => {
    deleteMutation.mutate(price.id, {
      onSuccess: () => {
        addToast(tToasts('seasonDeleted', { name: price.name }), 'success')
        onClose()
      },
      onError: (err) => {
        const message = formatApiError(err, locale)
        addToast(message, 'error')
      },
    })
  }

  const formatDateRange = (startStr: string, endStr: string) => {
    try {
      const s = formatDate(startStr, locale)
      const e = formatDate(endStr, locale)
      return `${s} - ${e}`
    } catch {
      return `${startStr} - ${endStr}`
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="bg-card text-card-foreground w-full max-w-[92vw] sm:max-w-[460px] p-6 sm:p-7 rounded-[24px] border border-border shadow-xl">
        <div className="flex flex-col items-center text-center gap-3">
          {/* Top Warning Icon */}
          <TriangleAlert className="size-10 text-destructive shrink-0" strokeWidth={2.2} />

          <DialogHeader className="flex flex-col items-center gap-1">
            <DialogTitle className="text-lg font-semibold text-foreground tracking-tight text-center font-poppins">
              {tSeasonal('deleteSeasonTitle')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground text-center">
              {tSeasonal('deleteSeasonDesc', { name: price.name })}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Pricing Details */}
        <div className="mt-4 flex flex-col gap-2 text-sm font-sans text-left bg-secondary/40 p-4 rounded-xl border border-border/50">
          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[105px] shrink-0">{tSeasonal('season')}:</span>
            <span className="text-foreground font-medium truncate">{price.name}</span>
          </div>

          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[105px] shrink-0">{tSeasonal('roomType')}:</span>
            <span className="text-foreground font-medium">
              {roomTypeName}
            </span>
          </div>

          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[105px] shrink-0">{tSeasonal('rate')}:</span>
            <span className="text-foreground font-medium">
              {formatCurrency(price.rate, locale)}
            </span>
          </div>

          <div className="flex items-center justify-start gap-3">
            <span className="text-muted-foreground font-normal w-[105px] shrink-0">{tSeasonal('duration')}:</span>
            <span className="text-foreground font-medium">
              {formatDateRange(price.startDate, price.endDate)}
            </span>
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-4 bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex flex-col gap-1.5 text-left font-sans">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-5 text-destructive shrink-0" />
            <span className="font-medium text-xs text-destructive leading-normal">
              {tSeasonal('deleteSeasonWarning')}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3 font-sans">
          <button
            type="button"
            onClick={onClose}
            disabled={deleteMutation.isPending}
            className="h-11 flex-1 rounded-full bg-secondary text-foreground text-sm font-semibold hover:bg-secondary-hover transition-all duration-150 active:scale-[0.98] cursor-pointer flex items-center justify-center border border-border"
          >
            {tSeasonal('cancel')}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="h-11 flex-1 rounded-full bg-destructive text-destructive-foreground text-sm font-semibold hover:bg-destructive/90 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center"
          >
            {tSeasonal('confirmDelete')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
