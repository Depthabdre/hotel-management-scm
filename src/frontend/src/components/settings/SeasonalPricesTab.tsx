'use client'

import React, { useState } from 'react'
import { useToastStore } from '@/store/toast.store'
import {
  useSeasonalPricesQuery,
  useDeleteSeasonalPriceMutation,
} from '@/hooks/pricing/useSeasonalPrices'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FilePenLine, Trash2, Plus, MoreVertical, MoreHorizontal, TriangleAlert } from 'lucide-react'
import { SeasonalPrice } from '@/types/pricing'
import { AddSeasonModal } from '@/components/settings/seasonal-prices/AddSeasonModal'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'

import { useLocale, useTranslations } from 'next-intl'
import { formatApiError, formatDate, formatRoomType, formatCurrency } from '@/lib/i18n/formatters'
import { useRoomTypesQuery } from '@/hooks/rooms/useRoomTypes'
import { RoomTypeItem } from '@/types/room-types'

export function SeasonalPricesTab() {
  const locale = useLocale()
  const tSeasonal = useTranslations('SeasonalPricing')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const addToast = useToastStore((state) => state.addToast)

  const page = 1
  const limit = 10
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE')
  const [selectedPrice, setSelectedRoomPrice] = useState<SeasonalPrice | null>(null)
  const [openMenuPriceId, setOpenMenuPriceId] = useState<number | null>(null)
  const [deleteConfirmPriceId, setDeleteConfirmPriceId] = useState<number | null>(null)

  const { data: roomTypesData } = useRoomTypesQuery({ includeInactive: true })
  const roomTypes = React.useMemo(() => roomTypesData?.data ?? [], [roomTypesData?.data])
  const roomTypeMap = React.useMemo(() => {
    const map = new Map<number, RoomTypeItem>()
    roomTypes.forEach((rt) => map.set(rt.id, rt))
    return map
  }, [roomTypes])

  const getRoomTypeName = (price: SeasonalPrice) => {
    if (price.roomType?.name) return price.roomType.name
    if (price.roomTypeId && roomTypeMap.has(price.roomTypeId)) {
      return roomTypeMap.get(price.roomTypeId)!.name
    }
    if (price.type) {
      return typeof price.type === 'object' ? price.type.name : formatRoomType(price.type, tEnums)
    }
    return tSeasonal('allRoomTypes')
  }

  const { data, isLoading } = useSeasonalPricesQuery({ page, limit, activeOnly: true })
  const deleteMutation = useDeleteSeasonalPriceMutation()

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id, {
        onSuccess: () => {
          addToast(tToasts('seasonDeleted'), 'success')
          setDeleteConfirmPriceId(null)
        },
        onError: (err: unknown) => {
          const message = formatApiError(err, locale)
          addToast(message, 'error')
        },
      })
    } catch {
      // Handled in onError
    }
  }

  const handleOpenCreate = () => {
    setOpenMenuPriceId(null)
    setModalMode('CREATE')
    setSelectedRoomPrice(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (price: SeasonalPrice) => {
    setOpenMenuPriceId(null)
    setModalMode('EDIT')
    setSelectedRoomPrice(price)
    setIsModalOpen(true)
  }

  const list = (data?.data || []).filter((p) => p.active !== false);

  const formatSeasonDate = (date: string) => {
    return formatDate(date, locale);
  }

  return (
    <>
      {/* Header row */}
      <div className="mb-10 flex items-center justify-between">
        <h2 className="text-lg font-normal text-foreground leading-7 font-poppins">
          {tSeasonal('pricingList')}
        </h2>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 rounded-3xl bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-medium text-primary-foreground transition-all active:scale-[0.98] cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          {tSeasonal('addPricing')}
        </button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center font-semibold text-muted-foreground">
          <span className="animate-pulse">{tSeasonal('loadingPricing')}</span>
        </div>
      ) : (
        <>
          {/* Mobile card view */}
          <div className="flex min-w-0 max-w-full flex-col gap-6 sm:hidden">
            {list.length === 0 ? (
              <div className="py-12 text-center text-xs font-medium text-muted-foreground">
                {tSeasonal('noPricingFound')}
              </div>
            ) : (
              list.map((price: SeasonalPrice) => {
                const isMenuOpen = openMenuPriceId === price.id
                return (
                  <article
                    key={price.id}
                    className="relative min-h-[80px] w-full rounded-2xl bg-card border border-border px-4 py-4 shadow-xs"
                  >
                    <div className="grid grid-cols-[44px_1fr_28px] items-center">
                      <span className="text-left text-xs font-semibold leading-4 text-foreground">
                        {formatCurrency(price.rate, locale)}
                      </span>
                      <span className="flex min-w-0 flex-col items-start">
                        <span className="w-full truncate text-xs font-medium leading-5 text-foreground">
                          {price.name}
                        </span>
                        <span className="flex w-full items-center gap-2 truncate text-xs font-normal leading-5 text-muted-foreground">
                          <span>
                            {formatSeasonDate(price.startDate)} - {formatSeasonDate(price.endDate)}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-border" />
                          <span>
                            {getRoomTypeName(price)}
                          </span>
                        </span>
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setOpenMenuPriceId((current) =>
                            current === price.id ? null : price.id
                          )
                        }
                        aria-label={`Open actions for ${price.name}`}
                        className="h-[34px] w-[26px] rounded-full text-muted-foreground hover:bg-transparent hover:text-foreground"
                      >
                        <MoreVertical size={18} />
                      </Button>
                    </div>

                    {isMenuOpen && (
                      <div className="absolute right-7 top-[58px] z-30 flex items-center gap-1 rounded-b-[10px] rounded-tl-[10px] bg-popover text-popover-foreground border border-border px-3 py-2 shadow-xl">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(price)}
                          aria-label={`Edit ${price.name}`}
                          className="h-7 w-7 rounded-full text-foreground hover:bg-secondary"
                        >
                          <FilePenLine size={13} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setOpenMenuPriceId(null)
                            setDeleteConfirmPriceId(price.id)
                          }}
                          aria-label={`Delete ${price.name}`}
                          className="h-7 w-7 rounded-full text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <Table className="w-full text-left">
              <TableHeader className="bg-secondary/50">
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="w-12 text-xs font-semibold text-foreground">
                    <span className="sr-only">Select</span>
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">
                    {tSeasonal('seasonName')}
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">
                    {tSeasonal('roomType')}
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">
                    {tSeasonal('rate')}
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-foreground">
                    {tSeasonal('actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-sm font-normal text-foreground [&_tr:last-child]:border-b">
                {list.length === 0 ? (
                  <TableRow className="border-b border-border hover:bg-transparent">
                    <TableCell colSpan={5} className="py-12 text-center font-medium text-muted-foreground">
                      {tSeasonal('noPricingFound')}
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((price: SeasonalPrice) => (
                    <TableRow
                      key={price.id}
                      className="border-b border-border transition-colors hover:bg-secondary/40"
                    >
                      <TableCell>
                        <span className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-border bg-background" />
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{price.name}</TableCell>
                      <TableCell>
                        {getRoomTypeName(price)}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center justify-center min-w-[70px] px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300 border border-emerald-300">
                          {formatCurrency(price.rate, locale)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-95 cursor-pointer"
                              title={tSeasonal('actions')}
                            >
                              <MoreHorizontal className="h-5 w-5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-[160px] rounded-2xl border border-border bg-popover text-popover-foreground p-2 shadow-xl">
                            <DropdownMenuItem
                              onClick={() => handleOpenEdit(price)}
                              className="cursor-pointer gap-2 text-foreground font-medium text-[13px] rounded-xl hover:bg-secondary focus:bg-secondary"
                            >
                              <FilePenLine className="h-4 w-4 text-muted-foreground" />
                              <span>{tSeasonal('editPricing')}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteConfirmPriceId(price.id)}
                              className="cursor-pointer gap-2 text-destructive font-medium text-[13px] rounded-xl focus:text-destructive focus:bg-destructive/10 hover:bg-destructive/10 mt-1"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>{tSeasonal('deletePricing')}</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* FAB for mobile */}
      <button
        type="button"
        onClick={handleOpenCreate}
        className="fixed bottom-8 right-[35px] z-30 flex h-[50px] w-[50px] items-center justify-center gap-2.5 rounded-full bg-primary p-[13px] text-primary-foreground shadow-md transition active:scale-95 sm:hidden"
        title={tSeasonal('addPricing')}
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {isModalOpen && (
        <AddSeasonModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          mode={modalMode}
          initialData={selectedPrice}
        />
      )}

      <AlertDialog
        open={deleteConfirmPriceId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmPriceId(null)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia>
              <TriangleAlert className="text-destructive" />
            </AlertDialogMedia>
            <AlertDialogTitle>{tSeasonal('deleteSeasonTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {tSeasonal('deleteSeasonWarning')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tSeasonal('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => deleteConfirmPriceId && handleDelete(deleteConfirmPriceId)}
            >
              {tSeasonal('confirmDelete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
