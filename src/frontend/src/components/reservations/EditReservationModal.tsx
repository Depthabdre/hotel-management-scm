import React, { useState } from 'react';
import { Reservation, UpdateReservationPayload } from '@/types/reservations';
import { RoomType, RoomTypeSummary } from '@/types/rooms';
import { RoomTypeItem } from '@/types/room-types';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Combobox, ComboboxOption } from '@/components/ui/combobox';
import { 
  useUpdateReservationMutation, 
  useExtendStayMutation, 
  useRoomAvailabilityQuery 
} from '@/hooks/reservations/useReservations';
import { useRoomsQuery } from '@/hooks/rooms/useRooms';
import { editReservationSchema } from '@/lib/validations/booking';
import { getRoomMaxOccupancy } from '@/lib/validations/room';
import { useToastStore } from '@/store/toast.store';
import { format, addDays, differenceInCalendarDays } from 'date-fns';
import { Calendar as CalendarIcon, CircleAlert, CalendarPlus, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations, useLocale } from 'next-intl';
import { formatCurrency, formatRoomType, formatDate } from '@/lib/i18n/formatters';

interface EditReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation;
}

export function EditReservationModal({ isOpen, onClose, reservation }: EditReservationModalProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const addToast = useToastStore((state) => state.addToast);
  const updateMutation = useUpdateReservationMutation();
  const extendMutation = useExtendStayMutation();
  const [visibleError, setVisibleError] = useState<Error | null>(null);

  const isCheckedIn = reservation.status === 'CHECKED_IN';
  const isConfirmed = reservation.status === 'CONFIRMED';

  // Status-based field permission logic
  const isCheckInDisabled = isConfirmed || isCheckedIn || reservation.status === 'CHECKED_OUT';
  const isRoomDisabled = isCheckedIn || reservation.status === 'CHECKED_OUT';
  const isGuestsDisabled = isCheckedIn || reservation.status === 'CHECKED_OUT';

  // Form State initialized with current reservation data
  const [startDate, setStartDate] = useState<Date | undefined>(new Date(reservation.checkIn));
  const [endDate, setEndDate] = useState<Date | undefined>(new Date(reservation.checkOut));
  const [roomId, setRoomId] = useState<string>(reservation.roomId.toString());
  const [adults, setAdults] = useState<string>(reservation.adults.toString());
  const [children, setChildren] = useState<string>(reservation.children.toString());
  const [notes, setNotes] = useState<string>(reservation.notes || '');

  const [isStartDateOpen, setIsStartDateOpen] = useState(false);
  const [isEndDateOpen, setIsEndDateOpen] = useState(false);

  const currentCheckOutDate = new Date(reservation.checkOut);
  currentCheckOutDate.setHours(0, 0, 0, 0);

  const extraNights = endDate && isCheckedIn ? differenceInCalendarDays(endDate, currentCheckOutDate) : 0;
  const extraCost = extraNights > 0 ? extraNights * Number(reservation.room.baseRate) : 0;

  const formatToYYYYMMDD = (date: Date) => format(date, 'yyyy-MM-dd');

  const formattedFrom = startDate ? formatToYYYYMMDD(startDate) : '';
  const formattedTo = endDate ? formatToYYYYMMDD(endDate) : '';

  // Query all rooms for exact maxOccupancy lookup across all rooms
  const { data: allRoomsData } = useRoomsQuery({ limit: 100 });

  // Query room availability for selected dates
  const { data: roomsData, isLoading: isRoomsLoading } = useRoomAvailabilityQuery(
    formattedFrom,
    formattedTo,
    !isRoomDisabled && !!startDate && !!endDate
  );

  // Combobox room options combining available rooms with assigned room
  const roomOptions: ComboboxOption[] = React.useMemo(() => {
    const available = roomsData?.data ?? [];
    const list: Array<{ id: number; number: string; type: RoomType | string | RoomTypeItem | RoomTypeSummary; floor?: number; baseRate?: string; basePrice?: string; currentPrice?: string }> = [...available];
    if (reservation.room && !list.some((r) => r.id === reservation.room.id)) {
      list.unshift(reservation.room);
    }
    return list.map((r) => {
      const rate = ('currentPrice' in r && r.currentPrice) || r.basePrice || r.baseRate || (typeof r.type === 'object' && r.type !== null ? (r.type as RoomTypeItem | RoomTypeSummary).fromPrice || (r.type as RoomTypeItem | RoomTypeSummary).basePrice : '0') || '0';
      return {
        value: String(r.id),
        label: `${tReservations('roomNumber', { number: r.number })} (${formatRoomType(r.type, tEnums)})`,
        description: r.floor !== undefined ? `${tReservations('floorNumber', { floor: r.floor })} • ${formatCurrency(rate, locale)}` : `${formatRoomType(r.type, tEnums)}`,
      };
    });
  }, [roomsData?.data, reservation.room, tReservations, tEnums, locale]);

  // Real-time capacity lookup for selected room
  const selectedRoomObj = React.useMemo(() => {
    const targetId = parseInt(roomId, 10);
    if (!targetId) return null;
    const allList = allRoomsData?.data ?? [];
    const foundInAll = allList.find((r) => r.id === targetId);
    if (foundInAll) return foundInAll;
    const availList = roomsData?.data ?? [];
    return availList.find((r) => r.id === targetId) || null;
  }, [allRoomsData?.data, roomsData?.data, roomId]);

  const adultsNum = parseInt(adults, 10) || 0;
  const childrenNum = children.trim() ? parseInt(children, 10) || 0 : 0;
  const totalGuests = adultsNum + childrenNum;
  const maxCap = getRoomMaxOccupancy(selectedRoomObj);
  const isOccupancyExceeded = !isCheckedIn && totalGuests > maxCap;

  const isPending = updateMutation.isPending || extendMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!endDate) {
      setVisibleError(new Error('Please select a check-out date.'));
      return;
    }

    if (isCheckedIn) {
      if (endDate <= currentCheckOutDate) {
        setVisibleError(new Error('New check-out date must be after the current check-out date.'));
        return;
      }

      try {
        await extendMutation.mutateAsync({
          id: reservation.id,
          payload: { checkOut: formatToYYYYMMDD(endDate) },
        });
        addToast(tReservations('extendedSuccess'), 'success');
        onClose();
      } catch (err: unknown) {
        const resolvedError = err instanceof Error ? err : new Error('Failed to extend stay');
        setVisibleError(resolvedError);
        setTimeout(() => setVisibleError(null), 5000);
      }
      return;
    }

    if (!startDate) {
      setVisibleError(new Error('Please select both start and end dates.'));
      return;
    }

    const validationResult = editReservationSchema.safeParse({
      checkIn: startDate,
      checkOut: endDate,
      roomId: parseInt(roomId, 10),
      adults: adultsNum,
      children: childrenNum,
      notes: notes.trim(),
    });

    if (!validationResult.success) {
      const firstMessage = validationResult.error.issues[0]?.message || 'Invalid parameters';
      setVisibleError(new Error(firstMessage));
      return;
    }

    if (selectedRoomObj && totalGuests > maxCap) {
      setVisibleError(
        new Error(tReservations('occupancyLimitError', { max: maxCap }))
      );
      return;
    }

    const payload: UpdateReservationPayload = {
      checkIn: formatToYYYYMMDD(startDate),
      checkOut: formatToYYYYMMDD(endDate),
      roomId: parseInt(roomId, 10),
      adults: adultsNum,
      children: childrenNum,
      ...(notes.trim() && { notes: notes.trim() }),
    };

    try {
      await updateMutation.mutateAsync({ id: reservation.id, payload });
      addToast(tReservations('updatedSuccess'), 'success');
      onClose();
    } catch (err: unknown) {
      const resolvedError = err instanceof Error ? err : new Error('Failed to update reservation');
      setVisibleError(resolvedError);
      setTimeout(() => setVisibleError(null), 5000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card w-full max-w-[95vw] sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-[var(--radius-large,24px)] border border-border shadow-xl font-poppins text-card-foreground">
        
        <DialogHeader className="pb-4 border-b border-border">
          <DialogTitle className="text-xl font-bold text-foreground">
            {isCheckedIn
              ? `${tReservations('extendStayTitle')} • ${tReservations('roomNumber', { number: reservation.room.number })}`
              : `${tReservations('editBookingTitle')} #BI-00${reservation.id}`}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground font-medium mt-1">
            {isCheckedIn
              ? tReservations('extendStayTitle')
              : isConfirmed
              ? tReservations('editBookingTitle')
              : tReservations('subtitle')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6 pt-5">
          
          {/* Extension Cost Preview Banner */}
          {isCheckedIn && extraNights > 0 && (
            <div className="flex items-center justify-between p-3.5 bg-primary/15 border border-primary/40 rounded-2xl text-foreground text-xs font-medium animate-in fade-in">
              <div className="flex items-center gap-2">
                <CalendarPlus size={16} className="text-foreground shrink-0" />
                <span>
                  {tReservations('extraNights')}: <strong className="font-semibold">{tReservations('nightsCount', { count: extraNights })}</strong>
                </span>
              </div>
              <span className="font-bold text-sm text-foreground">
                +{formatCurrency(extraCost, locale)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Start Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 min-h-[18px] whitespace-nowrap">
                <span>{tReservations('checkIn')} <span className="text-destructive">*</span></span>
                {isCheckInDisabled && <Lock className="size-3 text-muted-foreground shrink-0" />}
              </label>
              <Popover open={isStartDateOpen} onOpenChange={setIsStartDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={isCheckInDisabled}
                    className={cn(
                      "w-full px-4 h-10 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-full text-xs font-semibold outline-none flex justify-between items-center bg-white dark:bg-card text-foreground cursor-pointer hover:border-border transition-all disabled:opacity-60 disabled:cursor-not-allowed",
                      !startDate && "text-muted-foreground"
                    )}
                  >
                    {startDate ? formatDate(startDate, locale) : <span>{tReservations('stepDates')}</span>}
                    <CalendarIcon className="w-4 h-4 text-muted-foreground opacity-60 flex-shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0 bg-popover border border-border rounded-md shadow-lg z-[10000] text-popover-foreground">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => {
                      setStartDate(d);
                      if (d && endDate && d >= endDate) {
                        setEndDate(addDays(d, 1));
                      }
                      setIsStartDateOpen(false);
                    }}
                    disabled={(date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return date < today;
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* End Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 min-h-[18px] whitespace-nowrap">
                <span>{isCheckedIn ? tReservations('extendStay') : tReservations('checkOut')} <span className="text-destructive">*</span></span>
              </label>
              <Popover open={isEndDateOpen} onOpenChange={setIsEndDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full px-4 h-10 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-full text-xs font-semibold outline-none flex justify-between items-center bg-white dark:bg-card text-foreground cursor-pointer hover:border-border transition-all",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    {endDate ? formatDate(endDate, locale) : <span>{tReservations('stepDates')}</span>}
                    <CalendarIcon className="w-4 h-4 text-muted-foreground opacity-60 flex-shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0 bg-popover border border-border rounded-md shadow-lg z-[10000] text-popover-foreground">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(d) => {
                      setEndDate(d);
                      setIsEndDateOpen(false);
                    }}
                    disabled={(date) => {
                      const minAllowed = isCheckedIn ? currentCheckOutDate : (startDate || new Date());
                      const threshold = new Date(minAllowed);
                      threshold.setHours(0, 0, 0, 0);
                      return date <= threshold;
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 min-h-[18px] whitespace-nowrap">
                <span>{tReservations('selectRoom')}</span>
                {isRoomDisabled && <Lock className="size-3 text-muted-foreground shrink-0" />}
              </label>
              <Combobox
                options={roomOptions}
                value={roomId}
                onChange={setRoomId}
                placeholder={tReservations('selectRoom')}
                searchPlaceholder={tReservations('searchPlaceholder')}
                emptyText={isRoomsLoading ? tReservations('loadingReservations') : tReservations('noRoomsAvailable')}
                disabled={isRoomDisabled}
                className="h-10 rounded-full border-border text-xs font-medium focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white dark:bg-card text-foreground"
                popoverClassName="min-w-80"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 min-h-[18px] whitespace-nowrap">
                <span>{tReservations('adults')} <span className="text-destructive">*</span></span>
                {isGuestsDisabled && <Lock className="size-3 text-muted-foreground shrink-0" />}
              </label>
              <Input
                type="number"
                min="1"
                disabled={isGuestsDisabled}
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className={cn(
                  "h-10 px-4 border rounded-full text-xs font-medium bg-white dark:bg-card text-foreground transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed",
                  adultsNum < 1
                    ? "border-destructive focus:border-destructive focus:ring-2 focus:ring-destructive/20"
                    : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
                )}
              />
              {adultsNum < 1 && (
                <span className="text-[11px] text-destructive font-medium mt-0.5">{tReservations('adultsCount', { count: 1 })}</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 min-h-[18px] whitespace-nowrap">
                <span>{tReservations('children')}</span>
                {isGuestsDisabled && <Lock className="size-3 text-muted-foreground shrink-0" />}
              </label>
              <Input
                type="number"
                min="0"
                disabled={isGuestsDisabled}
                value={children}
                onChange={(e) => setChildren(e.target.value)}
                placeholder="0"
                className="h-10 px-4 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-full text-xs font-medium bg-white dark:bg-card text-foreground transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Real-time Occupancy Warning Banner */}
          {isOccupancyExceeded && (
            <div className="flex items-center gap-2.5 p-3.5 bg-destructive/15 border border-destructive/30 rounded-2xl text-destructive text-xs font-medium animate-in fade-in slide-in-from-top-1">
              <CircleAlert size={16} className="shrink-0 text-destructive" />
              <span>
                {tReservations('occupancyLimitError', { max: maxCap })}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {tReservations('specialNotes')}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tReservations('specialNotes')}
              rows={3}
              className="w-full p-4 border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-[16px] text-xs font-medium outline-none transition-all resize-none bg-white dark:bg-card text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* Self Dismissing Form Error */}
          {visibleError && (
            <div className="animate-in fade-in slide-in-from-top-2">
              <FormAlert error={visibleError} />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} className="px-6 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground font-semibold text-xs cursor-pointer transition-colors">
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isPending || isOccupancyExceeded || (!isCheckedIn && adultsNum < 1) || (isCheckedIn && extraNights <= 0)}
              className="px-8 h-10 bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs rounded-full shadow-xs transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isPending
                ? tReservations('updating')
                : isCheckedIn
                ? `${tReservations('extendStay')} (${tReservations('nightsCount', { count: extraNights })})`
                : tReservations('saveChanges')}
            </Button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  );
}