'use client'

import React, { useState } from 'react'
import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { SearchInput } from '@/components/ui/SearchInput'
import { useSeasonalPricesQuery } from '@/hooks/pricing/useSeasonalPrices'
import { useRoomTypesQuery } from '@/hooks/rooms/useRoomTypes'
import { SeasonalPrice } from '@/types/pricing'
import { RoomTypeItem } from '@/types/room-types'
import { Plus, RefreshCcw, FilePenLine, Trash2 } from 'lucide-react'
import { AddSeasonModal } from '@/components/settings/seasonal-prices/AddSeasonModal'
import { DeleteSeasonModal } from '@/components/settings/seasonal-prices/DeleteSeasonModal'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useToastStore } from '@/store/toast.store'
import { useLocale, useTranslations } from 'next-intl'
import { formatDate, formatRoomType, formatCurrency } from '@/lib/i18n/formatters'
import { usePageTour } from '@/components/guidance/useGuidanceStore'

function SeasonalPricingContent() {
  const locale = useLocale()
  const tSeasonal = useTranslations('SeasonalPricing')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // First-encounter interactive walkthrough for Seasonal Pricing
  usePageTour('SEASONAL_PRICING')

  const urlSearch = searchParams.get('search') || ''
  const urlPage = Number(searchParams.get('page')) || 1

  const [limit, setLimit] = useState(10)
  const [typeFilter, setTypeFilter] = useState<string>('ALL')

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE')
  const [selectedPrice, setSelectedPrice] = useState<SeasonalPrice | null>(null)
  const [deleteConfirmPrice, setDeleteConfirmPrice] = useState<SeasonalPrice | null>(null)

  const addToast = useToastStore((state) => state.addToast)

  // Load hotel room types from server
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

  // Query seasonal prices from server with server-side search and roomTypeId filter
  const { data, isLoading, refetch } = useSeasonalPricesQuery({
    page: urlPage,
    limit,
    roomTypeId: typeFilter === 'ALL' ? undefined : Number(typeFilter),
    search: urlSearch.trim() || undefined,
    activeOnly: true,
  })

  const handleOpenCreate = () => {
    setModalMode('CREATE')
    setSelectedPrice(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (price: SeasonalPrice) => {
    setModalMode('EDIT')
    setSelectedPrice(price)
    setIsModalOpen(true)
  }

  const rawList = React.useMemo(() => data?.data ?? [], [data?.data])
  const filteredList = React.useMemo(() => {
    return rawList.filter((p) => {
      if (p.active === false) return false
      if (typeFilter !== 'ALL') {
        return p.roomTypeId === Number(typeFilter)
      }
      return true
    })
  }, [rawList, typeFilter])

  const total = data?.meta?.total ?? filteredList.length
  const totalPages = Math.ceil(total / limit) || 1

  const formatSeasonDate = (dateStr: string) => {
    return formatDate(dateStr, locale)
  }

  const getPaginationItems = (currentPage: number, lastPage: number) => {
    if (lastPage <= 3) return Array.from({ length: lastPage }, (_, i) => i + 1)
    if (currentPage === 1) return [1, 2, 3]
    if (currentPage === lastPage) return [lastPage - 2, lastPage - 1, lastPage]
    return [currentPage - 1, currentPage, currentPage + 1]
  }

  return (
    <div className="flex flex-col gap-6 lg:h-full pb-2 lg:overflow-hidden lg:px-2">
      {/* Main Container */}
      <section className="flex-1 flex flex-col min-h-0 overflow-visible lg:overflow-y-auto relative bg-transparent lg:bg-card p-0 lg:p-6 rounded-none lg:rounded-[24px] border-0 lg:border lg:border-border/50 shadow-none lg:shadow-xs">
        <div className="flex flex-col shrink-0">
          {/* Header & Refresh */}
          <div className="flex items-center justify-between mb-4 lg:mb-6">
            <h2 className="text-base lg:text-lg font-semibold tracking-tight text-foreground font-sans">
              {tSeasonal('pricingList')}
            </h2>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('ALL')
                router.replace(pathname, { scroll: false })
                refetch()
                addToast(tToasts('pricingListRefreshed'), 'success')
              }}
              className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
              aria-label="Refresh pricing list"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
            <div data-tour="seasonal-search" className="w-full lg:flex-1 lg:max-w-xl">
              <SearchInput
                placeholder={tSeasonal('searchPlaceholder')}
                containerClassName="w-full"
                className="h-10 rounded-full text-sm"
              />
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
              {/* Room Type Filter */}
              <div data-tour="seasonal-filters" className="w-full sm:w-auto">
                <Select
                  value={typeFilter}
                  onValueChange={(val) => {
                    setTypeFilter(val)
                    const params = new URLSearchParams(searchParams.toString())
                    params.set('page', '1')
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
                  }}
                >
                  <SelectTrigger className="!h-10 w-full sm:w-44 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50">
                    <SelectValue placeholder={tSeasonal('roomType')} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    <SelectItem value="ALL">{tSeasonal('allRoomTypes')}</SelectItem>
                    {roomTypes.map((rt) => (
                      <SelectItem key={rt.id} value={String(rt.id)}>
                        {rt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Add Seasonal Pricing Button */}
              <button
                type="button"
                data-tour="seasonal-add-btn"
                onClick={handleOpenCreate}
                className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
                <span>{tSeasonal('addPricing')}</span>
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold">
            <span className="animate-pulse">{tSeasonal('loadingPricing')}</span>
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Mobile Cards View */}
            <div className="lg:hidden flex flex-col gap-3">
              {filteredList.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground font-medium">
                  {tSeasonal('noPricingFound')}
                </div>
              ) : (
                filteredList.map((price: SeasonalPrice) => (
                  <div
                    key={price.id}
                    className="w-full bg-card rounded-2xl p-4 border border-border shadow-xs flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          {price.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {getRoomTypeName(price)}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300 text-xs font-semibold">
                        {formatCurrency(price.rate, locale)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                      <span className="text-muted-foreground font-medium">
                        {formatSeasonDate(price.startDate)} - {formatSeasonDate(price.endDate)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(price)}
                          title={tSeasonal('editPricing')}
                          className="p-1.5 rounded-lg text-foreground hover:bg-secondary transition-colors"
                        >
                          <FilePenLine className="size-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmPrice(price)}
                          title={tSeasonal('deletePricing')}
                          className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="size-4" strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div data-tour="seasonal-table" className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
                  <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
                    <th className="py-3.5 px-4 w-[24%] font-medium">{tSeasonal('name')}</th>
                    <th className="py-3.5 px-4 w-[20%] font-medium">{tSeasonal('applicableType')}</th>
                    <th className="py-3.5 px-4 w-[16%] font-medium">{tSeasonal('rate')}</th>
                    <th className="py-3.5 px-4 w-[15%] font-medium">{tSeasonal('startDate')}</th>
                    <th className="py-3.5 px-4 w-[15%] font-medium">{tSeasonal('endDate')}</th>
                    <th className="py-3.5 px-4 w-[10%] text-center font-medium">{tSeasonal('actions')}</th>
                  </tr>
                </thead>
                <tbody className="text-sm font-normal text-foreground">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground font-normal">
                        {tSeasonal('noPricingFound')}
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((price: SeasonalPrice) => (
                      <tr
                        key={price.id}
                        className="hover:bg-secondary/40 transition-colors"
                      >
                        <td className="py-4 px-4 text-foreground font-normal truncate">
                          {price.name}
                        </td>
                        <td className="py-4 px-4 text-foreground font-normal truncate">
                          {getRoomTypeName(price)}
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center justify-center min-w-[70px] px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300 border border-emerald-300">
                            {formatCurrency(price.rate, locale)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-foreground font-normal whitespace-nowrap">
                          {formatSeasonDate(price.startDate)}
                        </td>
                        <td className="py-4 px-4 text-foreground font-normal whitespace-nowrap">
                          {formatSeasonDate(price.endDate)}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(price)}
                              title={tSeasonal('editPricing')}
                              className="p-1.5 rounded-lg text-foreground hover:bg-secondary transition-colors cursor-pointer"
                            >
                              <FilePenLine className="size-4" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmPrice(price)}
                              title={tSeasonal('deletePricing')}
                              className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="size-4" strokeWidth={2} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-4 mt-auto shrink-0 border-t border-border/40">
              <span className="text-sm text-muted-foreground font-semibold">
                {total === 0 ? '0 - 0 / 0' : `${(urlPage - 1) * limit + 1} - ${Math.min(urlPage * limit, total)} / ${total}`}
              </span>

              <div className="flex items-center gap-2">
                <label htmlFor="records-limit" className="text-sm text-muted-foreground font-semibold">
                  Records per page
                </label>
                <select
                  id="records-limit"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value))
                    const params = new URLSearchParams(searchParams.toString())
                    params.set('page', '1')
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
                  }}
                  className="appearance-none bg-white dark:bg-card border border-border px-6 h-[34px] text-[15px] text-foreground font-normal rounded-full cursor-pointer outline-none focus:border-primary hover:border-border transition-all text-center"
                  style={{ background: "url('data:image/svg+xml,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2371717a%27 stroke-width=%272.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpath d=%27m6 9 6 6 6-6%27/%3e%3c/svg%3e') no-repeat right 10px center", backgroundSize: "14px" }}
                >
                  {[5, 10, 20, 50].map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-stretch h-[34px] border border-border rounded-full overflow-hidden bg-white dark:bg-card shadow-2xs">
                <button
                  disabled={urlPage === 1}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString())
                    params.set('page', Math.max(1, urlPage - 1).toString())
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
                  }}
                  className="px-5 text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                >
                  Previous
                </button>
                {getPaginationItems(urlPage, totalPages).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => {
                      const params = new URLSearchParams(searchParams.toString())
                      params.set('page', pageNum.toString())
                      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
                    }}
                    className={`min-w-[44px] flex items-center justify-center border-l border-border text-[16px] transition-colors cursor-pointer ${
                      pageNum === urlPage
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-foreground hover:bg-secondary font-normal bg-white dark:bg-card'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  disabled={urlPage === totalPages || totalPages === 0}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString())
                    params.set('page', (urlPage + 1).toString())
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
                  }}
                  className="px-5 border-l border-border text-[15px] font-normal text-foreground hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add / Edit Season Modal */}
      {isModalOpen && (
        <AddSeasonModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedPrice(null)
          }}
          mode={modalMode}
          initialData={selectedPrice}
        />
      )}

      {/* Delete Season Modal */}
      {deleteConfirmPrice && (
        <DeleteSeasonModal
          isOpen={!!deleteConfirmPrice}
          onClose={() => setDeleteConfirmPrice(null)}
          price={deleteConfirmPrice}
        />
      )}
    </div>
  )
}

export default function SeasonalPricingPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">Loading Seasonal Pricing…</div>}>
      <SeasonalPricingContent />
    </React.Suspense>
  )
}
