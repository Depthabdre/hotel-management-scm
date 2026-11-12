'use client';

import React, { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateGuestMutation, useGuestsQuery } from '@/hooks/guests/useGuests';
import {
  useInfiniteRoomAvailabilityQuery,
  useCreateReservationMutation,
} from '@/hooks/reservations/useReservations';
import { useToastStore } from '@/store/toast.store';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { format, differenceInCalendarDays } from 'date-fns';
import {
  Check,
  CircleAlert,
  Calendar as CalendarIcon,
  ArrowLeft,
  Phone,
  Mail,
  ArrowRight,
  BedDouble,
  User,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { ActionSuccessCard } from '@/components/ui/ActionSuccessCard';
import { PrepaymentModal } from './PrepaymentModal';
import { Guest } from '@/types/guests';
import { Room, RoomType } from '@/types/rooms';
import { ReservationSource } from '@/types/reservations';
import {
  newGuestSchema,
  datesSchema,
  type NewGuestFormData,
  type DatesFormData,
} from '@/lib/validations/booking';
import { useTranslations, useLocale } from 'next-intl';
import { formatRoomType, formatCurrency, formatDate, formatCalendarMonthYear, toEthiopianDate } from '@/lib/i18n/formatters';

interface NewBookingWizardProps {
  onClose: () => void;
}

type StepType = 'SOURCE' | 'DATES' | 'GUEST' | 'ROOM' | 'CONFIRM';

const ORDER: StepType[] = ['SOURCE', 'DATES', 'GUEST', 'ROOM', 'CONFIRM'];

const ROOM_CATEGORIES: (RoomType | 'ALL')[] = ['ALL', 'SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'FAMILY'];

const getOrdinalFloor = (floor: number | null | undefined): string => {
  if (floor === null || floor === undefined || (floor as unknown) === '') return '';
  const num = Number(floor);
  if (isNaN(num)) return `${floor}`;
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return num + 'st';
  if (j === 2 && k !== 12) return num + 'nd';
  if (j === 3 && k !== 13) return num + 'rd';
  return num + 'th';
};

// Robust, fixed-size DayButton component that never stretches on selection and flows seamlessly through gaps
interface CustomDayButtonProps {
  day: { date: Date };
  modifiers: {
    selected?: boolean;
    disabled?: boolean;
    focused?: boolean;
    outside?: boolean;
    today?: boolean;
    selectedStart?: boolean;
    selectedEnd?: boolean;
    rangeMiddle?: boolean;
    rangeStartBridge?: boolean;
    rangeEndBridge?: boolean;
    [key: string]: unknown;
  };
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  locale?: string;
}

function CustomRangeDayButton({
  day,
  modifiers,
  onClick,
  disabled,
  locale = 'en',
}: CustomDayButtonProps) {
  const isStart = Boolean(modifiers?.selectedStart);
  const isEnd = Boolean(modifiers?.selectedEnd);
  const isMiddle = Boolean(modifiers?.rangeMiddle);
  const isBridgeStart = Boolean(modifiers?.rangeStartBridge);
  const isBridgeEnd = Boolean(modifiers?.rangeEndBridge);
  const isSelectedSingle = Boolean(modifiers?.selected && !isMiddle);
  const isToday = Boolean(modifiers?.today);
  const isDisabled = Boolean(disabled || modifiers?.disabled);
  const isOutside = Boolean(modifiers?.outside);

  const dateNum = locale === 'am' ? (toEthiopianDate(day.date)?.day ?? day.date.getDate()) : day.date.getDate();

  return (
    <div
      className={cn(
        'relative w-full h-8 flex items-center justify-center p-0',
        isMiddle && 'bg-[#ecfccb] dark:bg-primary/20',
        isBridgeStart && 'after:absolute after:inset-y-0 after:right-0 after:w-1/2 after:bg-[#ecfccb] dark:after:bg-primary/20 after:z-0',
        isBridgeEnd && 'before:absolute before:inset-y-0 before:left-0 before:w-1/2 before:bg-[#ecfccb] dark:before:bg-primary/20 before:z-0',
        isStart && 'rounded-l-full',
        isEnd && 'rounded-r-full'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={isDisabled}
        className={cn(
          'relative z-10 size-8 rounded-full flex items-center justify-center text-xs font-poppins transition-all duration-150',
          'hover:bg-primary hover:text-primary-foreground focus:outline-none',
          isStart || isEnd || isSelectedSingle
            ? 'bg-primary text-primary-foreground font-bold shadow-xs'
            : isMiddle
            ? 'text-foreground font-medium hover:bg-primary/80'
            : isToday
            ? 'border border-primary text-foreground font-semibold'
            : 'text-foreground font-normal',
          isDisabled && 'text-muted-foreground/30 pointer-events-none hover:bg-transparent hover:text-muted-foreground/30',
          isOutside && 'text-muted-foreground/30 pointer-events-none'
        )}
      >
        {dateNum}
      </button>
    </div>
  );
}

// Custom Single Month Header that preserves previous navigation when switching between months
interface CustomCalendarHeaderProps {
  monthDate: Date;
  onMonthChange: (newMonth: Date) => void;
  minDate?: Date;
  locale?: string;
}

function CustomCalendarHeader({ monthDate, onMonthChange, minDate, locale = 'en' }: CustomCalendarHeaderProps) {
  const handlePrev = () => {
    const prev = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
    onMonthChange(prev);
  };

  const handleNext = () => {
    const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
    onMonthChange(next);
  };

  const isPreviousDisabled = React.useMemo(() => {
    if (!minDate) return false;
    const currentMonthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const minMonthStart = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
    return currentMonthStart <= minMonthStart;
  }, [monthDate, minDate]);

  return (
    <div className="flex items-center justify-center gap-3 w-full py-1 mb-2 shrink-0">
      <button
        type="button"
        onClick={handlePrev}
        disabled={isPreviousDisabled}
        className="size-7 flex items-center justify-center rounded-full bg-secondary hover:bg-accent text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer border border-border/60 shrink-0"
        title="Previous month"
      >
        <ChevronLeft size={15} />
      </button>

      <span className="text-sm font-medium font-poppins text-foreground tracking-tight min-w-[120px] text-center select-none">
        {formatCalendarMonthYear(monthDate, locale)}
      </span>

      <button
        type="button"
        onClick={handleNext}
        className="size-7 flex items-center justify-center rounded-full bg-secondary hover:bg-accent text-foreground transition-colors cursor-pointer border border-border/60 shrink-0"
        title="Next month"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

export function NewBookingWizard({ onClose }: NewBookingWizardProps) {
  const locale = useLocale();
  const tReservations = useTranslations('Reservations');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const router = useRouter();
  const addToast = useToastStore((state) => state.addToast);

  const [currentStep, setCurrentStep] = useState<StepType>('SOURCE');
  const [reservationSource, setReservationSource] = useState<ReservationSource>('WALK_IN');

  const stepLabels: { key: StepType; label: string }[] = [
    { key: 'SOURCE', label: tReservations('stepSource') },
    { key: 'DATES', label: tReservations('stepDates') },
    { key: 'GUEST', label: tReservations('stepGuest') },
    { key: 'ROOM', label: tReservations('stepRoom') },
    { key: 'CONFIRM', label: tReservations('stepConfirm') },
  ];

  // Guest State
  const [registeredGuest, setRegisteredGuest] = useState<Guest | null>(null);
  const [guestSearchTerm, setGuestSearchTerm] = useState('');
  const [notes, setNotes] = useState('');

  // Dates State
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [leftCalendarMonth, setLeftCalendarMonth] = useState<Date>(new Date());
  const [rightCalendarMonth, setRightCalendarMonth] = useState<Date>(new Date());

  // Room State
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [activeRoomFilter, setActiveRoomFilter] = useState<RoomType | 'ALL'>('ALL');
  const roomListRef = React.useRef<HTMLDivElement>(null);
  const [canScrollDownRooms, setCanScrollDownRooms] = useState(false);

  // Occupancy & Confirmation State
  const [adultsCount, setAdultsCount] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [occupancyError, setOccupancyError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isDepositPaid, setIsDepositPaid] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState('');
  const [createdTotalAmount, setCreatedTotalAmount] = useState<number>(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const checkRoomScroll = React.useCallback(() => {
    const el = roomListRef.current;
    if (!el) return;
    const isScrollable = el.scrollHeight > el.clientHeight + 10;
    const isAtBottom = Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight - 15;
    setCanScrollDownRooms(isScrollable && !isAtBottom);
  }, []);

  const guestForm = useForm<NewGuestFormData>({
    resolver: zodResolver(newGuestSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
    },
  });

  const datesForm = useForm<DatesFormData>({
    resolver: zodResolver(datesSchema),
    mode: 'onChange',
    defaultValues: {
      checkIn: undefined,
      checkOut: undefined,
    },
  });

  const formattedFrom = startDate ? format(startDate, 'yyyy-MM-dd') : '';
  const formattedTo = endDate ? format(endDate, 'yyyy-MM-dd') : '';

  const shouldSearch = guestSearchTerm.length >= 2;
  const { data: searchData, isLoading: isSearching } = useGuestsQuery(
    shouldSearch
      ? {
          search: guestSearchTerm,
          page: 1,
          limit: 10,
          excludeReserved: true,
          from: formattedFrom || undefined,
          to: formattedTo || undefined,
        }
      : {}
  );

  const createGuestMutation = useCreateGuestMutation();
  const createReservationMutation = useCreateReservationMutation();

  // Network-Driven Progressive Room Availability Infinite Query
  const {
    data: infiniteRoomsData,
    isLoading: isRoomsLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteRoomAvailabilityQuery(
    formattedFrom,
    formattedTo,
    activeRoomFilter === 'ALL' ? undefined : activeRoomFilter,
    10,
    currentStep === 'ROOM' && !!startDate && !!endDate
  );

  const availableRoomsList = infiniteRoomsData?.pages.flatMap((page) => page.data || []) || [];
  const totalRoomsCount = infiniteRoomsData?.pages[0]?.meta?.total ?? availableRoomsList.length;

  React.useEffect(() => {
    const timer = setTimeout(() => {
      checkRoomScroll();
    }, 100);
    return () => clearTimeout(timer);
  }, [infiniteRoomsData, currentStep, activeRoomFilter, checkRoomScroll]);

  const activeError = createGuestMutation.error || createReservationMutation.error;
  const isPending = createGuestMutation.isPending || createReservationMutation.isPending;

  const handleSelectGuest = (guest: Guest) => {
    setRegisteredGuest(guest);
    guestForm.setValue('fullName', guest.fullName, { shouldValidate: true });
    guestForm.setValue('phone', guest.phone, { shouldValidate: true });
    guestForm.setValue('email', guest.email || '', { shouldValidate: true });
    setGuestSearchTerm('');
    addToast(`${tReservations('roomSelected')}: ${guest.fullName}`, 'success');
  };

  const handleClearSelectedGuest = () => {
    setRegisteredGuest(null);
    guestForm.reset({
      fullName: '',
      phone: '',
      email: '',
    });
  };

  const handleNextFromGuest = async () => {
    if (registeredGuest) {
      setCurrentStep('ROOM');
      return;
    }

    const isValid = await guestForm.trigger();
    if (!isValid) return;

    const values = guestForm.getValues();

    try {
      const res = await createGuestMutation.mutateAsync({
        fullName: values.fullName,
        phone: values.phone,
        ...(values.email && { email: values.email }),
      });
      setRegisteredGuest(res.data);
      addToast(tReservations('guestCreatedSuccess'), 'success');
      setCurrentStep('ROOM');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to create guest profile. Please check the fields and try again.';
      addToast(msg, 'error');
      setTimeout(() => createGuestMutation.reset(), 5000);
    }
  };

  const handleNextFromDates = async () => {
    if (!startDate || !endDate) {
      datesForm.trigger();
      return;
    }

    datesForm.setValue('checkIn', startDate, { shouldValidate: true });
    datesForm.setValue('checkOut', endDate, { shouldValidate: true });

    const isValid = await datesForm.trigger();
    if (!isValid) return;

    setCurrentStep('GUEST');
  };

  const handleNextFromRoom = () => {
    if (!selectedRoom) {
      addToast(tReservations('selectRoom'), 'error');
      return;
    }
    setOccupancyError(null);
    setCurrentStep('CONFIRM');
  };

  const handleIncrementAdults = () => {
    if (!selectedRoom) return;
    const maxCap = selectedRoom.maxOccupancy || 1;
    const currentTotal = adultsCount + childrenCount;
    if (currentTotal >= maxCap) {
      setOccupancyError(tReservations('occupancyLimitError', { max: maxCap }));
      return;
    }
    setOccupancyError(null);
    setAdultsCount((prev) => prev + 1);
  };

  const handleDecrementAdults = () => {
    setOccupancyError(null);
    setAdultsCount((prev) => Math.max(1, prev - 1));
  };

  const handleIncrementChildren = () => {
    if (!selectedRoom) return;
    const maxCap = selectedRoom.maxOccupancy || 1;
    const currentTotal = adultsCount + childrenCount;
    if (currentTotal >= maxCap) {
      setOccupancyError(tReservations('occupancyLimitError', { max: maxCap }));
      return;
    }
    setOccupancyError(null);
    setChildrenCount((prev) => prev + 1);
  };

  const handleDecrementChildren = () => {
    setOccupancyError(null);
    setChildrenCount((prev) => Math.max(0, prev - 1));
  };

  const handleConfirmBooking = async () => {
    if (!registeredGuest || !selectedRoom || !startDate || !endDate) return;

    const maxCap = selectedRoom.maxOccupancy || 1;
    const totalGuests = adultsCount + childrenCount;
    if (totalGuests > maxCap) {
      setOccupancyError(tReservations('occupancyLimitError', { max: maxCap }));
      addToast(
        tReservations('occupancyLimitError', { max: maxCap }),
        'error'
      );
      return;
    }

    if (adultsCount < 1) {
      addToast(tReservations('adultsCount', { count: 1 }), 'error');
      return;
    }

    try {
      const res = await createReservationMutation.mutateAsync({
        guestId: registeredGuest.id,
        roomId: selectedRoom.id,
        checkIn: formattedFrom,
        checkOut: formattedTo,
        adults: adultsCount,
        children: childrenCount,
        source: reservationSource,
        ...(notes && { notes }),
      });

      const createdRes = res?.data;
      const createdId = createdRes?.id;
      const idStr = createdId?.toString() || 'N/A';
      setConfirmedBookingId(idStr);
      if (createdRes?.totalAmount) {
        setCreatedTotalAmount(Number(createdRes.totalAmount));
      }

      if (reservationSource === 'PHONE' || reservationSource === 'ONLINE') {
        setIsDepositPaid(false);
        setIsPaymentModalOpen(true);
      } else {
        setIsDepositPaid(true);
        setIsSuccess(true);
        addToast(tReservations('bookingCreatedSuccess'), 'success');
      }
    } catch {
      setTimeout(() => createReservationMutation.reset(), 5000);
    }
  };

  const handleNext = () => {
    if (currentStep === 'SOURCE') setCurrentStep('DATES');
    else if (currentStep === 'DATES') handleNextFromDates();
    else if (currentStep === 'GUEST') handleNextFromGuest();
    else if (currentStep === 'ROOM') handleNextFromRoom();
  };

  const handleBack = () => {
    if (currentStep === 'SOURCE') onClose();
    else if (currentStep === 'DATES') setCurrentStep('SOURCE');
    else if (currentStep === 'GUEST') setCurrentStep('DATES');
    else if (currentStep === 'ROOM') setCurrentStep('GUEST');
    else if (currentStep === 'CONFIRM') setCurrentStep('ROOM');
  };

  const getStepStatus = (stepKey: StepType) => {
    const currentIndex = ORDER.indexOf(currentStep);
    const targetIndex = ORDER.indexOf(stepKey);
    if (targetIndex < currentIndex) return 'COMPLETED';
    if (targetIndex === currentIndex) return 'ACTIVE';
    return 'UPCOMING';
  };

  const handleRoomScroll = (e: React.UIEvent<HTMLDivElement>) => {
    checkRoomScroll();
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
      if (hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }
  };

  return (
    <div className="flex flex-col h-full w-full gap-4 lg:gap-5 animate-in fade-in zoom-in-95 duration-300 overflow-y-auto [scrollbar-width:thin] pb-4 pr-1">
      {activeError && (
        <div className="fixed bottom-20 right-8 z-[9999] w-[calc(100vw-64px)] md:w-[380px] shadow-card-shadow animate-in fade-in slide-in-from-bottom-5 duration-300">
          <FormAlert error={activeError} />
        </div>
      )}

      {/* Header - visible on first step only */}
      {currentStep === 'SOURCE' && (
        <div className="shrink-0 flex items-center gap-3">
          <button
            onClick={handleBack}
            className="size-10 flex items-center justify-center rounded-full bg-[#F2F2F2] dark:bg-secondary hover:bg-neutral-200 dark:hover:bg-accent transition-colors text-foreground cursor-pointer shrink-0"
            title={tCommon('close')}
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h2 className="text-large-text font-poppins text-foreground tracking-tight">
            {tReservations('bookingWizardTitle')}
          </h2>
        </div>
      )}

      {/* Stepper Card */}
      <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow px-5 pt-6 pb-4 lg:px-8 shrink-0 w-full overflow-hidden">
        <div className="relative flex w-full">
          {/* Background Line */}
          <div className="absolute top-5 left-[12.5%] right-[12.5%] h-[3px] bg-[#d4d4d4] dark:bg-[#354141] z-0 -translate-y-1/2 rounded-full" />

          {/* Active Line */}
          <div
            className="absolute top-5 left-[12.5%] h-[3px] bg-primary z-0 -translate-y-1/2 transition-all duration-500 rounded-full"
            style={{ width: `${(ORDER.indexOf(currentStep) / (ORDER.length - 1)) * 75}%` }}
          />

          {stepLabels.map((step) => {
            const status = getStepStatus(step.key);
            const isDone = status === 'COMPLETED' || status === 'ACTIVE';
            return (
              <div key={step.key} className="flex-1 flex flex-col items-center relative z-10 gap-2">
                <span
                  className={cn(
                    'size-10 rounded-full flex items-center justify-center transition-all duration-300 bg-card',
                    isDone
                      ? 'border-2 border-primary bg-primary text-primary-foreground'
                      : 'border-2 border-[#d4d4d4] dark:border-[#354141] text-transparent'
                  )}
                >
                  {isDone && <Check className="size-5 text-primary-foreground" strokeWidth={3} />}
                </span>
                <span className="text-xsmall lg:text-small-text text-foreground font-poppins font-medium text-center whitespace-nowrap">
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Dynamic Screen-Filling Step Container */}
      <div className="flex-1 h-full flex flex-col justify-between min-h-0">
        {/* Step 1: SOURCE */}
        {currentStep === 'SOURCE' && (
          <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow p-6 lg:p-8 flex flex-col justify-between flex-1 min-h-[480px] h-full overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="shrink-0 flex flex-col gap-1">
              <p className="text-sm text-muted-foreground font-poppins">
                {tReservations('selectReservationType')}
              </p>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide px-2 py-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 items-stretch min-h-full">
                {/* Walk-In Card */}
                <div
                  onClick={() => setReservationSource('WALK_IN')}
                  className={cn(
                    'relative min-h-[200px] h-[36vh] max-h-[300px] w-full rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 group border-box',
                    reservationSource === 'WALK_IN'
                      ? 'border-4 border-primary shadow-lg'
                      : 'border border-border/60 opacity-85 hover:opacity-100'
                  )}
                >
                  <Image
                    src="/images/ReservationPeople.png"
                    alt={tReservations('sourceWalkIn')}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />
                  <div className="absolute inset-0 pt-6 pb-6 sm:pb-8 pr-6 pl-7 sm:pl-9 flex flex-col justify-end text-white z-10 pointer-events-none">
                    <h3 className="text-xl sm:text-2xl font-bold font-poppins tracking-tight text-white leading-tight">
                      {tReservations('sourceWalkIn')}
                    </h3>
                    <p className="text-xs text-[#e1e1e1] font-poppins font-light mt-1 line-clamp-1">
                      {tReservations('walkInVisitor')}
                    </p>
                  </div>
                </div>

                {/* Call-In Card */}
                <div
                  onClick={() => setReservationSource('PHONE')}
                  className={cn(
                    'relative min-h-[200px] h-[36vh] max-h-[300px] w-full rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 group border-box',
                    reservationSource === 'PHONE'
                      ? 'border-4 border-primary shadow-lg'
                      : 'border border-border/60 opacity-85 hover:opacity-100'
                  )}
                >
                  <Image
                    src="/HD/image (2).png"
                    alt={tReservations('sourcePhone')}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />
                  <div className="absolute inset-0 pt-6 pb-6 sm:pb-8 pr-6 pl-7 sm:pl-9 flex flex-col justify-end text-white z-10 pointer-events-none">
                    <h3 className="text-xl sm:text-2xl font-bold font-poppins tracking-tight text-white leading-tight">
                      {tReservations('sourcePhone')}
                    </h3>
                    <p className="text-xs text-[#e1e1e1] font-poppins font-light mt-1 line-clamp-1">
                      {tReservations('callInVisitor')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions: Cancel and Next */}
            <div className="shrink-0 pt-4 mt-auto flex items-center justify-end w-full border-t border-border/30">
              <div className="flex items-center gap-3 w-full sm:w-[50%] lg:w-[40%] ml-auto">
                <Button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
                >
                  {tCommon('cancel')}
                </Button>
                <Button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs"
                >
                  {tCommon('next')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: GUEST (Matching Reference Images 2 & 4 Exactly) */}
        {currentStep === 'GUEST' && (
          <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow p-6 lg:p-8 flex flex-col justify-between flex-1 min-h-[480px] h-full overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Scrollable Area */}
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide pr-1">
              <div className="flex flex-col gap-3">
                {/* 1. Top Search Bar */}
                <div className="flex flex-col gap-1 relative">
                  <label className="text-xs text-muted-foreground font-poppins font-normal">
                    {tReservations('searchExistingGuest')}
                  </label>
                  <div className="relative flex items-center">
                    <Search className="absolute left-3.5 size-4 text-muted-foreground pointer-events-none" />
                    <Input
                      value={guestSearchTerm}
                      onChange={(e) => setGuestSearchTerm(e.target.value)}
                      placeholder={tReservations('searchExistingGuest')}
                      className="h-10 rounded-full border-input bg-card text-medium-text pl-10 pr-5 font-poppins transition-colors focus-visible:ring-1 focus-visible:ring-primary"
                    />
                  </div>

                  {shouldSearch && !registeredGuest && (
                    <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto scrollbar-hide mt-1 p-2 bg-card rounded-2xl border border-border shadow-lg z-20 absolute top-full left-0 right-0">
                      {isSearching ? (
                        <div className="py-3 text-center text-xs font-medium text-muted-foreground animate-pulse font-poppins">
                          {tCommon('loading')}
                        </div>
                      ) : searchData?.data && searchData.data.length > 0 ? (
                        searchData.data.map((guest) => (
                          <button
                            key={guest.id}
                            type="button"
                            onClick={() => handleSelectGuest(guest)}
                            className="flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-accent transition-colors cursor-pointer"
                          >
                            <div className="size-8 rounded-full bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757] flex items-center justify-center text-xs font-bold text-foreground shrink-0 font-poppins">
                              {guest.fullName
                                .trim()
                                .split(/\s+/)
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0 font-poppins">
                              <p className="text-small-text font-semibold text-foreground truncate">
                                {guest.fullName}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {guest.phone}
                                {guest.email ? ` · ${guest.email}` : ''}
                              </p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="py-3 text-center text-xs font-medium text-muted-foreground font-poppins">
                          {tReservations('noReservationsFound')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Elegant Divider */}
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px bg-[#e4e4e7]" />
                  <span className="text-[10px] font-medium text-muted-foreground font-poppins uppercase tracking-wider">
                    {registeredGuest ? tReservations('primaryGuest') : tReservations('createNewGuest').toUpperCase()}
                  </span>
                  <div className="flex-1 h-px bg-[#e4e4e7]" />
                </div>

                {/* 3. Form & Illustration Grid */}
                <div className="grid lg:grid-cols-[6fr_4fr] gap-8 items-stretch">
                  {/* Left Column: Form */}
                  <div className="flex flex-col gap-4">
                    <FormProvider {...guestForm}>
                      <div className="flex flex-col gap-4">
                        {/* Row 1: Guest Name & Phone Number */}
                        <div className="flex flex-col md:flex-row gap-4 w-full">
                          <FormField
                            name="fullName"
                            render={({ field }) => (
                              <FormItem className="flex-1">
                                <FormLabel className="text-xs font-semibold font-poppins text-foreground flex items-center justify-between">
                                  <span>
                                    {tReservations('guestFullName')} <span className="text-destructive font-medium">*</span>
                                  </span>
                                  {registeredGuest && (
                                    <span className="text-[10px] text-muted-foreground font-normal flex items-center gap-1">
                                      <Lock size={10} /> {tReservations('roomSelected')} ·{' '}
                                      <button
                                        type="button"
                                        onClick={handleClearSelectedGuest}
                                        className="text-destructive hover:underline cursor-pointer"
                                      >
                                        {tReservations('editReservation')}
                                      </button>
                                    </span>
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    disabled={!!registeredGuest}
                                    readOnly={!!registeredGuest}
                                    placeholder={tReservations('guestFullName')}
                                    className={cn(
                                      'h-10 rounded-full border border-border text-foreground text-medium-text px-5 font-poppins transition-colors',
                                      registeredGuest
                                        ? 'bg-secondary text-foreground cursor-not-allowed opacity-90'
                                        : 'bg-white dark:bg-card'
                                    )}
                                  />
                                </FormControl>
                                <FormMessage className="font-poppins" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            name="phone"
                            render={({ field }) => (
                              <FormItem className="flex-1">
                                <FormLabel className="text-xs font-semibold font-poppins text-foreground flex items-center justify-between">
                                  <span>
                                    {tReservations('guestPhone')} <span className="text-destructive font-medium">*</span>
                                  </span>
                                  {registeredGuest && (
                                    <span className="text-[10px] text-muted-foreground font-normal flex items-center gap-1">
                                      <Lock size={10} /> {tReservations('roomSelected')}
                                    </span>
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    disabled={!!registeredGuest}
                                    readOnly={!!registeredGuest}
                                    placeholder={tReservations('guestPhone')}
                                    className={cn(
                                      'h-10 rounded-full border border-border text-foreground text-medium-text px-5 font-poppins transition-colors',
                                      registeredGuest
                                        ? 'bg-secondary text-foreground cursor-not-allowed opacity-90'
                                        : 'bg-white dark:bg-card'
                                    )}
                                  />
                                </FormControl>
                                <FormMessage className="font-poppins" />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Row 2: Email & Notes */}
                        <div className="flex flex-col md:flex-row gap-4 w-full">
                          <FormField
                            name="email"
                            render={({ field }) => (
                              <FormItem className="flex-1">
                                <FormLabel className="text-xs font-semibold font-poppins text-foreground flex items-center justify-between">
                                  <span>
                                    {tReservations('guestEmail')} <span className="text-destructive font-medium">*</span>
                                  </span>
                                  {registeredGuest && (
                                    <span className="text-[10px] text-muted-foreground font-normal flex items-center gap-1">
                                      <Lock size={10} /> {tReservations('roomSelected')}
                                    </span>
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    disabled={!!registeredGuest}
                                    readOnly={!!registeredGuest}
                                    placeholder={tReservations('guestEmail')}
                                    className={cn(
                                      'h-10 rounded-full border border-border text-foreground text-medium-text px-5 font-poppins transition-colors',
                                      registeredGuest
                                        ? 'bg-secondary text-foreground cursor-not-allowed opacity-90'
                                        : 'bg-white dark:bg-card'
                                    )}
                                  />
                                </FormControl>
                                <FormMessage className="font-poppins" />
                              </FormItem>
                            )}
                          />

                          <div className="flex-1 flex flex-col gap-1.5">
                            <label className="text-xs font-semibold font-poppins text-foreground">
                              {tReservations('specialNotes')}
                            </label>
                            <Input
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder={tReservations('specialNotes')}
                              className="h-10 rounded-full border border-border bg-white dark:bg-card text-foreground text-medium-text px-5 font-poppins"
                            />
                          </div>
                        </div>
                      </div>
                    </FormProvider>
                  </div>

                  {/* Right Column: Illustration */}
                  <div className="hidden lg:flex items-stretch justify-center self-stretch w-full">
                    <div className="relative w-full h-full min-h-[250px] rounded-2xl overflow-hidden">
                      <Image
                        src="/HD/image (2).png"
                        alt={tReservations('stepGuest')}
                        fill
                        className="object-contain"
                        priority
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions: Cancel and Next */}
            <div className="shrink-0 pt-4 mt-auto border-t border-border/30 flex items-center justify-end w-full">
              <div className="flex items-center gap-3 w-full sm:w-[50%] lg:w-[40%] ml-auto">
                <Button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
                >
                  {tCommon('previous')}
                </Button>
                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={isPending}
                  className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? tReservations('processing') : tCommon('next')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: DATES (Robust 50/50 Flexbox with Fixed DayButton & Continuous Flowing Background) */}
        {currentStep === 'DATES' && (
          <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow p-6 lg:p-8 flex flex-col justify-between flex-1 min-h-0 h-full overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin]">
              <div className="flex flex-col gap-4 pb-2">
                <p className="text-xs text-muted-foreground font-poppins font-normal">
                  {tReservations('chooseDates')}
                </p>

                <FormProvider {...datesForm}>
                  {/* Two 50/50 flex columns with equal heights */}
                  <div className="flex flex-col md:flex-row gap-6 w-full items-stretch justify-between">
                    {/* Left Column: Check In */}
                    <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3">
                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-xs font-semibold font-poppins text-foreground">
                          {tReservations('checkIn')} <span className="text-destructive">*</span>
                        </span>
                        <div className="flex items-center gap-2.5 h-10 px-4 bg-white dark:bg-card border border-border rounded-full w-full">
                          <CalendarIcon size={16} className="text-foreground shrink-0" />
                          <span className="text-xs text-foreground font-normal">
                            {startDate ? formatDate(startDate, locale) : tReservations('from')}
                          </span>
                        </div>
                      </div>

                      {/* Left Calendar (Check In) */}
                      <div className="bg-card border border-border rounded-2xl p-4 w-full flex-1 flex flex-col justify-between">
                        <CustomCalendarHeader
                          monthDate={leftCalendarMonth}
                          onMonthChange={setLeftCalendarMonth}
                          minDate={new Date()}
                          locale={locale}
                        />
                        <Calendar
                          className="w-full !bg-card flex-1 flex flex-col justify-between p-0"
                          mode="single"
                          captionLayout="label"
                          startMonth={new Date()}
                          fixedWeeks={true}
                          month={leftCalendarMonth}
                          onMonthChange={setLeftCalendarMonth}
                          selected={startDate}
                          onSelect={(d) => {
                            setStartDate(d);
                            if (d) datesForm.setValue('checkIn', d, { shouldValidate: true });
                            if (d && endDate && d >= endDate) {
                              setEndDate(undefined);
                              datesForm.setValue('checkOut', undefined as unknown as Date);
                            }
                          }}
                          disabled={{ before: new Date() }}
                          modifiers={{
                            selectedStart: startDate ? [startDate] : [],
                            rangeMiddle: (date) => !!(startDate && endDate && date > startDate && date < endDate),
                            rangeStartBridge: (date) =>
                              !!(startDate && endDate && startDate.toDateString() === date.toDateString()),
                          }}
                          classNames={{
                            months: 'w-full flex-1 flex flex-col justify-between bg-card',
                            month: 'w-full flex-1 flex flex-col justify-between space-y-2 bg-card',
                            nav: 'hidden',
                            month_caption: 'hidden',
                            month_grid: 'w-full border-collapse bg-card',
                            weekdays: 'grid grid-cols-7 w-full bg-card',
                            weekday: 'text-center text-xs font-normal text-muted-foreground w-full',
                            week: 'grid grid-cols-7 w-full mt-1 bg-card',
                            day: 'relative p-0 text-center h-8 w-full flex items-center justify-center font-normal text-xs',
                            today: '!bg-transparent !rounded-none',
                          }}
                          components={{
                            DayButton: (props: CustomDayButtonProps) => <CustomRangeDayButton locale={locale} {...props} />,
                          }}
                        />
                      </div>
                    </div>

                    {/* Right Column: Check Out */}
                    <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3">
                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-xs font-semibold font-poppins text-foreground">
                          {tReservations('checkOut')} <span className="text-destructive">*</span>
                        </span>
                        <div className="flex items-center gap-2.5 h-10 px-4 bg-white dark:bg-card border border-border rounded-full w-full">
                          <CalendarIcon size={16} className="text-foreground shrink-0" />
                          <span className="text-xs text-foreground font-normal">
                            {endDate ? formatDate(endDate, locale) : tReservations('to')}
                          </span>
                        </div>
                      </div>

                      {/* Right Calendar (Check Out) */}
                      <div className="bg-card border border-border rounded-2xl p-4 w-full flex-1 flex flex-col justify-between">
                        <CustomCalendarHeader
                          monthDate={rightCalendarMonth}
                          onMonthChange={setRightCalendarMonth}
                          minDate={startDate || new Date()}
                          locale={locale}
                        />
                        <Calendar
                          className="w-full !bg-card flex-1 flex flex-col justify-between p-0"
                          mode="single"
                          captionLayout="label"
                          startMonth={startDate || new Date()}
                          fixedWeeks={true}
                          month={rightCalendarMonth}
                          onMonthChange={setRightCalendarMonth}
                          selected={endDate}
                          onSelect={(d) => {
                            setEndDate(d);
                            if (d) datesForm.setValue('checkOut', d, { shouldValidate: true });
                          }}
                          disabled={(date) => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            if (date < today) return true;
                            if (startDate && date <= startDate) return true;
                            return false;
                          }}
                          modifiers={{
                            selectedEnd: endDate ? [endDate] : [],
                            rangeMiddle: (date) => !!(startDate && endDate && date > startDate && date < endDate),
                            rangeEndBridge: (date) =>
                              !!(startDate && endDate && endDate.toDateString() === date.toDateString()),
                          }}
                          classNames={{
                            months: 'w-full flex-1 flex flex-col justify-between bg-card',
                            month: 'w-full flex-1 flex flex-col justify-between space-y-2 bg-card',
                            nav: 'hidden',
                            month_caption: 'hidden',
                            month_grid: 'w-full border-collapse bg-card',
                            weekdays: 'grid grid-cols-7 w-full bg-card',
                            weekday: 'text-center text-xs font-normal text-muted-foreground w-full',
                            week: 'grid grid-cols-7 w-full mt-1 bg-card',
                            day: 'relative p-0 text-center h-8 w-full flex items-center justify-center font-normal text-xs',
                            today: '!bg-transparent !rounded-none',
                          }}
                          components={{
                            DayButton: (props: CustomDayButtonProps) => <CustomRangeDayButton locale={locale} {...props} />,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </FormProvider>
              </div>
            </div>

            {/* Actions: Back and Next */}
            <div className="shrink-0 pt-4 mt-auto border-t border-border/30 flex items-center justify-end w-full">
              <div className="flex items-center gap-3 w-full sm:w-[50%] lg:w-[40%] ml-auto">
                <Button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
                >
                  {tCommon('previous')}
                </Button>
                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={isPending}
                  className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? tReservations('processing') : tCommon('next')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: ROOM (16px rounded-2xl & Symmetrical Padding) */}
        {currentStep === 'ROOM' && (
          <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow p-6 lg:p-8 flex flex-col justify-between flex-1 min-h-[480px] h-full overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="shrink-0 mb-3">
                <p className="text-xs text-muted-foreground font-poppins font-normal">
                  {tReservations('availableRoomsCount', { count: totalRoomsCount })}
                </p>
              </div>

              {/* Room Categories - Space Between Across Full Width, NO BORDERS on unselected */}
              <div className="flex items-center justify-between w-full shrink-0 mb-5 px-1">
                {ROOM_CATEGORIES.map((cat) => {
                  const isSelected = activeRoomFilter === cat;
                  const label = cat === 'ALL' ? tReservations('allRoomTypes') : formatRoomType(cat, tEnums);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveRoomFilter(cat)}
                      className={cn(
                        'text-sm font-medium font-poppins transition-all duration-150 cursor-pointer border-0 outline-none',
                        isSelected
                          ? 'bg-[#d9f99d] text-primary-foreground font-semibold px-5 py-1.5 rounded-full shadow-none'
                          : 'text-[#737373] hover:text-foreground bg-transparent px-2 py-1.5'
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Room Cards List with 16px Rounded Cards and Symmetrical Padding */}
              <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
                <div
                  ref={roomListRef}
                  onScroll={handleRoomScroll}
                  className="flex-1 min-h-0 overflow-y-auto pl-2 pr-3.5 [scrollbar-width:thin] [scrollbar-color:hsl(var(--muted-foreground)/0.4)_hsl(var(--border)/0.4)] flex flex-col gap-3 py-2"
                >
                  {isRoomsLoading && availableRoomsList.length === 0 ? (
                    <div className="py-12 text-center text-xs font-medium text-muted-foreground animate-pulse font-poppins">
                      {tReservations('loadingReservations')}
                    </div>
                  ) : availableRoomsList.length === 0 ? (
                    <div className="py-12 text-center text-xs font-medium text-muted-foreground font-poppins">
                      {tReservations('noRoomsAvailable')}
                    </div>
                  ) : (
                    availableRoomsList.map((room) => {
                      const isSelected = selectedRoom?.id === room.id;
                      return (
                        <div
                          key={room.id}
                          onClick={() => setSelectedRoom(isSelected ? null : room)}
                          className={cn(
                            'flex items-center justify-between gap-4 p-5 bg-card rounded-2xl border border-border/50 shadow-xs transition-all duration-150 cursor-pointer hover:shadow-sm',
                            isSelected && 'border-primary ring-2 ring-primary/40 bg-primary/10 shadow-xs'
                          )}
                        >
                          <div className="flex items-center gap-6 min-w-0">
                            {/* Radio Circle */}
                            <span
                              className={cn(
                                'size-5 rounded-full border-[1.5px] flex items-center justify-center transition-all shrink-0',
                                isSelected ? 'border-primary' : 'border-border'
                              )}
                            >
                              {isSelected && <span className="size-2.5 rounded-full bg-primary" />}
                            </span>

                            {/* Room Number */}
                            <span className="text-sm font-semibold font-poppins text-foreground shrink-0">
                              {room.number}
                            </span>

                            {/* Room Type & Floor */}
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-medium font-poppins text-foreground capitalize truncate">
                                {formatRoomType(room.type, tEnums)}
                              </span>
                              <span className="text-xs font-normal font-poppins text-muted-foreground">
                                {room.floor !== undefined && room.floor !== null ? tReservations('floorNumber', { floor: room.floor }) : ''}
                              </span>
                            </div>
                          </div>

                          {/* Room Rate */}
                          <div className="flex flex-col items-end shrink-0">
                            <span className="text-sm font-semibold font-poppins text-foreground">
                              {formatCurrency(room.currentPrice || room.basePrice || (typeof room.type === 'object' && room.type !== null ? room.type.currentPrice || room.type.fromPrice || room.type.basePrice : room.baseRate) || '0', locale)}
                            </span>
                            <span className="text-[10px] font-normal font-poppins text-muted-foreground">
                              {tReservations('perNight')}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {isFetchingNextPage && (
                    <div className="py-3 text-center text-xs font-medium text-muted-foreground animate-pulse font-poppins">
                      {tReservations('loadingReservations')}
                    </div>
                  )}
                </div>

                {hasNextPage && canScrollDownRooms && (
                  <button
                    type="button"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/95 text-secondary-foreground text-xs font-semibold border border-border/80 shadow-[0_8px_20px_-4px_rgba(0,0,0,0.12)] backdrop-blur-md cursor-pointer transition-all duration-200 hover:bg-secondary-hover hover:border-primary/50 hover:scale-[1.03] active:scale-[0.98] animate-in fade-in zoom-in-95 group disabled:opacity-50"
                  >
                    <span>{isFetchingNextPage ? tReservations('loadingReservations') : tReservations('loadMoreRooms')}</span>
                    <div className="flex items-center justify-center size-4 rounded-full bg-primary/20 text-foreground transition-transform group-hover:translate-y-0.5">
                      <ChevronDown className="size-3 animate-bounce" />
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Actions: Back and Next */}
            <div className="shrink-0 pt-4 mt-auto border-t border-border/30 flex items-center justify-end w-full">
              <div className="flex items-center gap-3 w-full sm:w-[50%] lg:w-[40%] ml-auto">
                <Button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
                >
                  {tCommon('previous')}
                </Button>
                <Button
                  type="button"
                  onClick={handleNext}
                  disabled={isPending}
                  className="flex-1 h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? tReservations('processing') : tCommon('next')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: CONFIRM */}
        {currentStep === 'CONFIRM' &&
          registeredGuest &&
          selectedRoom &&
          startDate &&
          endDate &&
          (() => {
            const totalNights = differenceInCalendarDays(endDate, startDate);
            const formattedFloor = getOrdinalFloor(selectedRoom.floor);
            const rawRate = selectedRoom.currentPrice || selectedRoom.basePrice || (typeof selectedRoom.type === 'object' && selectedRoom.type !== null ? selectedRoom.type.currentPrice || selectedRoom.type.fromPrice || selectedRoom.type.basePrice : selectedRoom.baseRate);
            const nightlyRate = Number(rawRate || 0);
            const maxCap = (typeof selectedRoom.type === 'object' && selectedRoom.type !== null ? selectedRoom.type.capacity : selectedRoom.maxOccupancy) || 1;

            return (
              <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow p-6 lg:p-8 flex flex-col justify-between flex-1 min-h-[480px] h-full overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Scrollable content */}
                <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide pr-1">
                  <div className="flex flex-col gap-4">
                    {/* PRIMARY GUEST */}
                    <div className="flex items-center gap-4 lg:gap-6">
                      <div className="size-16 rounded-3xl bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757] flex items-center justify-center shrink-0 shadow-2xs">
                        <span className="text-base font-bold font-poppins text-foreground">
                          {registeredGuest.fullName
                            .trim()
                            .split(/\s+/)
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                          {tReservations('primaryGuest')}
                        </span>
                        <span className="text-lg font-semibold font-poppins text-foreground leading-6">
                          {registeredGuest.fullName}
                        </span>
                        <div className="flex items-center gap-2">
                          <Phone size={15} className="text-muted-foreground shrink-0" />
                          <span className="text-xs font-normal font-poppins text-muted-foreground">
                            {registeredGuest.phone}
                          </span>
                        </div>
                        {registeredGuest.email && (
                          <div className="flex items-center gap-2">
                            <Mail size={15} className="text-muted-foreground shrink-0" />
                            <span className="text-xs font-normal font-poppins text-muted-foreground">
                              {registeredGuest.email}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="h-px bg-muted-foreground/20 w-full" />

                    {/* DURATION OF STAY + ROOM ALLOCATION */}
                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch">
                      {/* Duration of Stay */}
                      <div className="flex flex-col gap-4 flex-1">
                        <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                          {tReservations('durationOfStay')}
                        </span>
                        <div className="flex items-center justify-between gap-4 bg-secondary/40 rounded-3xl shadow-xs border border-border/50 p-4 flex-1">
                          <div className="flex flex-col items-center gap-0 flex-1">
                            <span className="text-[10px] font-normal font-poppins text-muted-foreground">
                              {tReservations('checkIn').toUpperCase()}
                            </span>
                            <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">
                              {formatDate(startDate, locale)}
                            </span>
                          </div>
                          <div className="shrink-0 px-3">
                            <ArrowRight size={16} className="text-foreground" />
                          </div>
                          <div className="flex flex-col items-center gap-0 flex-1">
                            <span className="text-[10px] font-normal font-poppins text-muted-foreground">
                              {tReservations('checkOut').toUpperCase()}
                            </span>
                            <span className="text-sm lg:text-base font-medium font-poppins text-foreground text-center">
                              {formatDate(endDate, locale)}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-medium font-poppins shrink-0">
                          <span className="text-foreground">{tReservations('totalDuration')}: </span>
                          <span className="text-muted-foreground">
                            {tReservations('nightsCount', { count: totalNights })}
                          </span>
                        </p>
                      </div>

                      {/* Room Allocation */}
                      <div className="flex flex-col gap-4 flex-1">
                        <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                          {tReservations('roomAllocation')}
                        </span>
                        <div className="flex items-center gap-4 bg-secondary/40 rounded-3xl shadow-xs border border-border/50 p-4 flex-1">
                          <div className="size-12 rounded-xl flex items-center justify-center shrink-0 bg-secondary dark:bg-[#354141] border border-border dark:border-[#485757]">
                            <span className="text-base font-semibold font-poppins text-foreground">
                              {selectedRoom.number}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col">
                            <span className="text-base font-medium font-poppins text-foreground capitalize">
                              {formatRoomType(selectedRoom.type, tEnums)}
                            </span>
                            {formattedFloor && (
                              <span className="text-xs font-normal font-poppins text-muted-foreground">
                                {selectedRoom.floor !== undefined && selectedRoom.floor !== null ? tReservations('floorNumber', { floor: selectedRoom.floor }) : ''}
                              </span>
                            )}
                          </div>
                          <div className="shrink-0 flex flex-col items-end">
                            <span className="text-base font-medium font-poppins text-foreground">
                              {formatCurrency(nightlyRate, locale)}
                            </span>
                            <span className="text-[10px] font-normal font-poppins text-muted-foreground">
                              {tReservations('perNight')}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-normal font-poppins shrink-0">
                          <span className="text-foreground font-medium">{tReservations('maxOccupancy', { count: maxCap })}</span>
                        </p>
                      </div>
                    </div>

                    {/* OCCUPANCY CONTROLS */}
                    <div className="flex flex-col gap-3">
                      <span className="text-[10px] font-semibold font-poppins text-muted-foreground tracking-wider uppercase">
                        {tReservations('occupancy')}
                      </span>
                      <div className="grid grid-cols-2 gap-4 max-w-sm">
                        <div className="flex flex-col gap-2">
                          <label className="text-xsmall font-bold text-muted-foreground">
                            {tReservations('adults')} <span className="text-destructive">*</span>
                          </label>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleDecrementAdults}
                              className="size-10 rounded-full border border-input flex items-center justify-center text-foreground font-bold hover:bg-accent cursor-pointer transition-colors"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-small-text font-bold text-foreground">
                              {adultsCount}
                            </span>
                            <button
                              type="button"
                              onClick={handleIncrementAdults}
                              disabled={adultsCount + childrenCount >= maxCap}
                              className="size-10 rounded-full border border-input flex items-center justify-center text-foreground font-bold hover:bg-accent cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="text-xsmall font-bold text-muted-foreground">{tReservations('children')}</label>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleDecrementChildren}
                              className="size-10 rounded-full border border-input flex items-center justify-center text-foreground font-bold hover:bg-accent cursor-pointer transition-colors"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-small-text font-bold text-foreground">
                              {childrenCount}
                            </span>
                            <button
                              type="button"
                              onClick={handleIncrementChildren}
                              disabled={adultsCount + childrenCount >= maxCap}
                              className="size-10 rounded-full border border-input flex items-center justify-center text-foreground font-bold hover:bg-accent cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Strict Occupancy Limit Validation Alert */}
                      {(occupancyError || adultsCount + childrenCount >= maxCap) && (
                        <div className="flex items-center gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs font-poppins font-medium animate-in fade-in slide-in-from-top-1 max-w-md mt-1">
                          <CircleAlert size={16} className="shrink-0 text-amber-600" />
                          <span>
                            {occupancyError || tReservations('occupancyLimitError', { max: maxCap })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions: Back and Confirm */}
                {!isSuccess && (
                  <div className="shrink-0 pt-4 mt-auto border-t border-border/30 flex items-center justify-end w-full">
                    <div className="flex items-center gap-3 w-full sm:w-[50%] lg:w-[40%] ml-auto">
                      <Button
                        type="button"
                        onClick={handleBack}
                        className="flex-1 h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
                      >
                        {tCommon('previous')}
                      </Button>
                      {reservationSource === 'WALK_IN' ? (
                        <AlertDialog>
                          <AlertDialogTrigger asChild className="flex-1">
                            <Button
                              disabled={
                                isPending ||
                                (selectedRoom && adultsCount + childrenCount > maxCap)
                              }
                              className="w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isPending ? tReservations('confirmingBooking') : tReservations('confirmBooking')}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[var(--radius-large)] sm:rounded-[var(--radius-large)] flex flex-col gap-6 p-6 sm:p-8 max-w-md">
                            <AlertDialogHeader className="flex flex-col gap-2 text-center sm:text-center space-y-0 items-center">
                              <div className="w-full flex justify-center mb-2">
                                <div className="size-12 rounded-full bg-primary/20 flex items-center justify-center">
                                  <CalendarIcon size={24} className="text-primary" />
                                </div>
                              </div>
                              <AlertDialogTitle className="font-poppins text-h4 sm:text-h3 font-semibold text-foreground text-center w-full">
                                {tReservations('confirmReservation')}
                              </AlertDialogTitle>
                              <AlertDialogDescription className="font-poppins text-medium-text text-muted-foreground leading-relaxed text-center w-full">
                                {tReservations('confirmModalDesc', { guest: registeredGuest.fullName })}
                              </AlertDialogDescription>
                            </AlertDialogHeader>

                            <div className="flex flex-col gap-4 py-5 mt-2 border-t border-border">
                              {/* Guest */}
                              <div className="flex items-start gap-3">
                                <User size={18} className="text-foreground shrink-0 mt-0.5" />
                                <div className="flex flex-col">
                                  <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">
                                    {tReservations('guestName')}
                                  </span>
                                  <span className="text-[14px] font-poppins font-medium text-foreground leading-tight">
                                    {registeredGuest.fullName}
                                  </span>
                                </div>
                              </div>

                              {/* Stay Date */}
                              <div className="flex items-start gap-3">
                                <CalendarIcon size={18} className="text-foreground shrink-0 mt-0.5" />
                                <div className="flex flex-col">
                                  <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">
                                    {tReservations('durationOfStay')}
                                  </span>
                                  <span className="text-[14px] font-poppins font-medium text-foreground leading-tight mb-1">
                                    {formatDate(startDate, locale)} - {formatDate(endDate, locale)}
                                  </span>
                                  <span className="text-[12px] font-poppins text-muted-foreground leading-tight">
                                    {tReservations('nightsCount', { count: totalNights })}
                                  </span>
                                </div>
                              </div>

                              {/* Room */}
                              <div className="flex items-start gap-3">
                                <BedDouble size={18} className="text-foreground shrink-0 mt-0.5" />
                                <div className="flex flex-col">
                                  <span className="text-[12px] font-poppins text-muted-foreground leading-tight mb-1">
                                    {tReservations('roomDetails')}
                                  </span>
                                  <span className="text-[14px] font-poppins font-medium text-foreground leading-tight">
                                    {selectedRoom.number}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <AlertDialogFooter className="flex flex-col gap-3 sm:flex-col sm:space-x-0 w-full mt-2">
                              <AlertDialogAction
                                onClick={() => handleConfirmBooking()}
                                disabled={isPending}
                                className="w-full h-12 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-sm cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs m-0 sm:m-0"
                              >
                                {isPending ? tReservations('confirmingBooking') : tReservations('yesConfirmBooking')}
                              </AlertDialogAction>
                              <AlertDialogCancel className="w-full h-12 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground font-medium font-poppins text-sm cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs m-0 sm:m-0">
                                {tReservations('noGoBack')}
                              </AlertDialogCancel>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      ) : (
                        <Button
                          disabled={
                            isPending ||
                            (selectedRoom && adultsCount + childrenCount > maxCap)
                          }
                          onClick={() => handleConfirmBooking()}
                          className="flex-1 w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isPending
                            ? tReservations('processing')
                            : reservationSource === 'PHONE' || reservationSource === 'ONLINE'
                            ? tReservations('confirmAndCreate')
                            : tReservations('confirmBooking')}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        {/* Success Modal Overlay */}
        {isSuccess && registeredGuest && selectedRoom && (
          <div className="fixed inset-0 z-[9999] bg-black/30 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <ActionSuccessCard
              title={
                !isDepositPaid && (reservationSource === 'PHONE' || reservationSource === 'ONLINE')
                  ? tReservations('bookingCreatedPending')
                  : reservationSource === 'PHONE' || reservationSource === 'ONLINE'
                  ? tReservations('bookingFinalized')
                  : tReservations('bookingConfirmedSuccess')
              }
              description={
                !isDepositPaid && (reservationSource === 'PHONE' || reservationSource === 'ONLINE') ? (
                  <>
                    {tReservations('bookingPendingDesc', {
                      guest: registeredGuest.fullName,
                      id: confirmedBookingId,
                      room: selectedRoom.number,
                    })}
                  </>
                ) : (
                  <>
                    {tReservations('bookingFinalizedDesc', {
                      guest: registeredGuest.fullName,
                      id: confirmedBookingId,
                      room: selectedRoom.number,
                    })}
                  </>
                )
              }
              buttonText={reservationSource === 'WALK_IN' ? tReservations('continueToCheckIn') : tReservations('goToReservationList')}
              onButtonClick={() => {
                if (reservationSource === 'WALK_IN') {
                  router.push(`/checkin?reservationId=${confirmedBookingId}`);
                }
                onClose();
              }}
              imageSrc="/HD/image (3).png"
              className="w-full max-w-2xl"
            />
          </div>
        )}

        {isPaymentModalOpen && confirmedBookingId && (
          <PrepaymentModal
            isOpen={isPaymentModalOpen}
            onClose={() => {
              setIsDepositPaid(false);
              setIsPaymentModalOpen(false);
              setIsSuccess(true);
              addToast(tReservations('bookingCreatedPending'), 'info');
            }}
            reservationId={parseInt(confirmedBookingId, 10)}
            totalAmount={
              createdTotalAmount ||
              (selectedRoom && startDate && endDate
                ? Number(selectedRoom.currentPrice || selectedRoom.basePrice || (typeof selectedRoom.type === 'object' && selectedRoom.type !== null ? selectedRoom.type.currentPrice || selectedRoom.type.fromPrice || selectedRoom.type.basePrice : selectedRoom.baseRate || 0)) * differenceInCalendarDays(endDate, startDate)
                : 0)
            }
            guestName={registeredGuest?.fullName}
            roomNumber={selectedRoom?.number}
            isPhoneBooking={true}
            onSuccess={() => {
              setIsDepositPaid(true);
              setIsPaymentModalOpen(false);
              setIsSuccess(true);
            }}
          />
        )}
      </div>
    </div>
  );
}

