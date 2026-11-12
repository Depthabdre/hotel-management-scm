'use client'

import React, { useState } from 'react'
import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { SearchInput } from '@/components/ui/SearchInput'
import { useUsersQuery } from '@/hooks/useUsers'
import { User } from '@/types/user'
import { Plus, RefreshCcw, FilePenLine, Ban, RotateCcw } from 'lucide-react'
import { AddStaffModal } from '@/components/settings/staff/AddStaffModal'
import { EditStaffModal } from '@/components/settings/staff/EditStaffModal'
import { DeactivateStaffModal } from '@/components/settings/staff/DeactivateStaffModal'
import { ReactivateStaffModal } from '@/components/settings/staff/ReactivateStaffModal'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useToastStore } from '@/store/toast.store'
import { useLocale, useTranslations } from 'next-intl'
import { formatDate as formatI18nDate, formatRole } from '@/lib/i18n/formatters'
import { usePageTour } from '@/components/guidance/useGuidanceStore'

type StatusFilterType = 'ALL' | 'ACTIVE' | 'DEACTIVATED'

function StaffPageContent() {
  const locale = useLocale()
  const tStaff = useTranslations('Staff')
  const tEnums = useTranslations('Enums')
  const tToasts = useTranslations('Toasts')

  // Automatically triggers first-encounter step-by-step guidance for Staff
  usePageTour('STAFF')

  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const urlSearch = searchParams.get('search') || ''
  const urlPage = Number(searchParams.get('page')) || 1

  const [limit, setLimit] = useState(10)
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL')

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deactivatingUser, setDeactivatingUser] = useState<User | null>(null)
  const [reactivatingUser, setReactivatingUser] = useState<User | null>(null)

  const addToast = useToastStore((state) => state.addToast)

  // Map status filter to backend query params
  const activeParam =
    statusFilter === 'ACTIVE'
      ? true
      : statusFilter === 'DEACTIVATED'
      ? false
      : undefined

  // Query users from server
  const { data, isLoading, refetch } = useUsersQuery({
    search: urlSearch || undefined,
    page: urlPage,
    limit,
    active: activeParam,
    includeInactive: statusFilter === 'ALL' || statusFilter === 'DEACTIVATED',
  })

  const rawUsers = data?.data ?? []
  const filteredUsers = rawUsers.filter((u) => {
    if (u.active !== undefined) {
      if (statusFilter === 'ACTIVE') return u.active
      if (statusFilter === 'DEACTIVATED') return !u.active
      return true
    }
    // Fallback if backend hasn't deployed active in serializer yet
    const isUserActive = u.active !== false
    if (statusFilter === 'ACTIVE') return isUserActive
    if (statusFilter === 'DEACTIVATED') return !isUserActive
    return true
  })

  const total = data?.meta?.total ?? filteredUsers.length
  const totalPages = Math.ceil(total / limit) || 1

  const formatDate = (dateStr: string) => {
    return formatI18nDate(dateStr, locale)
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
              {tStaff('staffList')}
            </h2>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL')
                router.replace(pathname, { scroll: false })
                refetch()
                addToast(tToasts('staffListRefreshed'), 'success')
              }}
              className="w-7 h-7 rounded-full border border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/60 transition-colors cursor-pointer bg-transparent outline-none focus:outline-none"
              aria-label="Refresh staff list"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 w-full">
            <div data-tour="staff-search" className="w-full lg:flex-1 lg:max-w-xl">
              <SearchInput
                placeholder={tStaff('searchPlaceholder')}
                containerClassName="w-full"
                className="h-10 rounded-full text-sm"
              />
            </div>

            <div data-tour="staff-filters" className="flex items-center gap-3 w-full lg:w-auto lg:ml-auto">
              {/* Status Filter Dropdown */}
              <Select
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val as StatusFilterType)}
              >
                <SelectTrigger className="!h-10 w-full sm:w-40 bg-card border-border rounded-full text-xs font-medium text-foreground justify-center gap-2 cursor-pointer hover:bg-secondary/50">
                  <SelectValue placeholder={tStaff('status')} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="ALL">{tStaff('allStatuses')}</SelectItem>
                  <SelectItem value="ACTIVE">{tStaff('active')}</SelectItem>
                  <SelectItem value="DEACTIVATED">{tStaff('deactivated')}</SelectItem>
                </SelectContent>
              </Select>

              {/* Add Staff Button */}
              <button
                data-tour="staff-add-btn"
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center justify-center gap-2 px-5 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all duration-150 active:scale-[0.97] border border-transparent cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Plus size={16} strokeWidth={2.5} className="text-primary-foreground shrink-0" />
                <span>{tStaff('addStaff')}</span>
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground font-semibold">
            <span className="animate-pulse">{tStaff('loadingStaff')}</span>
          </div>
        ) : (
          <div data-tour="staff-table" className="flex flex-col flex-1 min-h-0">
            {/* Mobile Cards View */}
            <div className="lg:hidden flex flex-col gap-3">
              {filteredUsers.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground font-medium">
                  {tStaff('noStaffFound')}
                </div>
              ) : (
                filteredUsers.map((user: User) => {
                  const isActive = user.active !== undefined ? user.active : user.active !== false
                  return (
                    <div
                      key={user.id}
                      className="w-full bg-card rounded-2xl p-4 border border-border shadow-xs flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-base font-semibold text-foreground">
                            {user.firstName} {user.lastName}
                          </h3>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        {isActive ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300 text-xs font-semibold">
                            {tStaff('active')}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-rose-800 dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300 text-xs font-semibold">
                            {tStaff('deactivated')}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                        <span className="text-muted-foreground font-medium">
                          {tStaff('rolePrefix')}{' '}
                          <span className="text-foreground">{formatRole(user.role, tEnums)}</span>
                        </span>
                        <div className="flex items-center gap-1">
                          {isActive ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingUser(user)}
                                title={tStaff('editStaff')}
                                className="p-1.5 rounded-lg text-foreground hover:bg-secondary transition-colors"
                              >
                                <FilePenLine className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeactivatingUser(user)}
                                title={tStaff('deactivateStaff')}
                                className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                              >
                                <Ban className="size-4" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReactivatingUser(user)}
                              title={tStaff('reactivateStaff')}
                              className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors"
                            >
                              <RotateCcw className="size-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 scrollbar-hide relative">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="sticky top-0 bg-[#FAFAF9] dark:bg-secondary/70 backdrop-blur-xs z-10">
                  <tr className="text-[13px] font-medium text-muted-foreground tracking-normal">
                    <th className="py-3.5 px-4 w-[18%] font-medium">{tStaff('firstName')}</th>
                    <th className="py-3.5 px-4 w-[18%] font-medium">{tStaff('lastName')}</th>
                    <th className="py-3.5 px-4 w-[25%] font-medium">{tStaff('email')}</th>
                    <th className="py-3.5 px-4 w-[15%] font-medium">{tStaff('role')}</th>
                    <th className="py-3.5 px-4 w-[12%] font-medium">{tStaff('createdAt')}</th>
                    <th className="py-3.5 px-4 w-[16%] text-center font-medium">{tStaff('status')}</th>
                    <th className="py-3.5 px-4 w-[10%] text-center font-medium">{tStaff('actions')}</th>
                  </tr>
                </thead>
                <tbody className="text-sm font-medium">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground font-normal">
                        {tStaff('noStaffFound')}
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user: User) => {
                      const isActive = user.active !== undefined ? user.active : user.active !== false
                      return (
                        <tr
                          key={user.id}
                          className="hover:bg-secondary/40 transition-colors"
                        >
                          <td className="py-4 px-4 text-foreground font-medium truncate">
                            {user.firstName}
                          </td>
                          <td className="py-4 px-4 text-foreground font-medium truncate">
                            {user.lastName}
                          </td>
                          <td className="py-4 px-4 text-muted-foreground font-normal truncate" title={user.email}>
                            {user.email}
                          </td>
                          <td className="py-4 px-4 text-foreground font-medium truncate">
                            {formatRole(user.role, tEnums)}
                          </td>
                          <td className="py-4 px-4 text-muted-foreground font-normal whitespace-nowrap">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="py-4 px-4 text-center">
                            {isActive ? (
                              <span className="inline-flex items-center justify-center w-[116px] h-[30px] rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300 text-xs font-semibold select-none">
                                {tStaff('active')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center w-[116px] h-[30px] rounded-full bg-rose-100 border border-rose-300 text-rose-800 dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-300 text-xs font-semibold select-none">
                                {tStaff('deactivated')}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {isActive ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setEditingUser(user)}
                                    title={tStaff('editStaff')}
                                    className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                  >
                                    <FilePenLine className="size-4" strokeWidth={2} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeactivatingUser(user)}
                                    title={tStaff('deactivateStaff')}
                                    className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                                  >
                                    <Ban className="size-4" strokeWidth={2.2} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <div className="w-7 h-7" aria-hidden="true" />
                                  <button
                                    type="button"
                                    onClick={() => setReactivatingUser(user)}
                                    title={tStaff('reactivateStaff')}
                                    className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                  >
                                    <RotateCcw className="size-4" strokeWidth={2} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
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

              <div className="flex items-stretch h-[34px] border border-border rounded-full overflow-hidden bg-white dark:bg-card">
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

      {/* Add Staff Modal */}
      {isAddModalOpen && (
        <AddStaffModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}

      {/* Edit Staff Modal */}
      {editingUser && (
        <EditStaffModal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          user={editingUser}
        />
      )}

      {/* Deactivate Staff Modal */}
      {deactivatingUser && (
        <DeactivateStaffModal
          isOpen={!!deactivatingUser}
          onClose={() => setDeactivatingUser(null)}
          user={deactivatingUser}
        />
      )}

      {/* Reactivate Staff Modal */}
      {reactivatingUser && (
        <ReactivateStaffModal
          isOpen={!!reactivatingUser}
          onClose={() => setReactivatingUser(null)}
          user={reactivatingUser}
        />
      )}
    </div>
  )
}

export default function StaffPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-muted-foreground animate-pulse font-semibold">Loading Staff…</div>}>
      <StaffPageContent />
    </React.Suspense>
  )
}
