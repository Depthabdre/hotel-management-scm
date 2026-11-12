'use client';

import React, { useState } from 'react';
import { Reservation } from '@/types/reservations';
import { Check, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { VerifyGuestStep } from './steps/VerifyGuestStep';
import { UploadIdStep } from './steps/UploadIdStep';
import { CompleteCheckInStep } from './steps/CompleteCheckInStep';
import { useGuestDetailQuery } from '@/hooks/guests/useGuests';

interface CheckInWizardProps {
  reservation: Reservation;
  onClose: () => void;
}

type WizardStep = 1 | 2 | 3;

export function CheckInWizard({ reservation, onClose }: CheckInWizardProps) {
  const tCheckIn = useTranslations('CheckIn');
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const { data: guestDetailData } = useGuestDetailQuery(reservation.guestId);
  const preloadedGuest = guestDetailData?.data;

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [idFormData, setIdFormData] = useState<{ idType?: 'FAYDA' | 'PASSPORT'; idCode?: string } | null>(null);

  const stepLabels = [
    { key: 1, label: tCheckIn('stepVerifyGuest') },
    { key: 2, label: tCheckIn('stepUploadId') },
    { key: 3, label: tCheckIn('stepCompleteCheckIn') },
  ];

  const handleNext = () => {
    if (currentStep < 3) setCurrentStep((prev) => (prev + 1) as WizardStep);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
    } else {
      onClose();
    }
  };

  const getStepStatus = (stepKey: number) => {
    if (stepKey < currentStep) return 'COMPLETED';
    if (stepKey === currentStep) return 'ACTIVE';
    return 'UPCOMING';
  };

  return (
    <div className="flex flex-col h-full w-full gap-4 lg:gap-5 animate-in fade-in zoom-in-95 duration-300 overflow-y-hidden font-poppins">
      
      {/* Header (Only on Step 1) */}
      {currentStep === 1 && (
        <div className="shrink-0 flex items-center gap-3">
          <button
            onClick={onClose}
            className="size-10 flex items-center justify-center rounded-full bg-secondary hover:bg-accent transition-colors text-foreground cursor-pointer"
            title={tCheckIn('backToList')}
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h2 className="text-large-text font-poppins text-foreground tracking-tight">
            {tCheckIn('checkInFlow')}
          </h2>
        </div>
      )}

      {/* Stepper Card */}
      <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow px-5 pt-6 pb-4 lg:px-8 shrink-0 w-full overflow-hidden">
        <div className="relative flex w-full">
          {/* Background Line */}
          <div 
            className="absolute top-5 h-[3px] bg-[#d4d4d4] dark:bg-[#354141] z-0 -translate-y-1/2 rounded-full" 
            style={{ left: '16.66%', right: '16.66%' }} 
          />

          {/* Active Line */}
          <div
            className="absolute top-5 h-[3px] bg-primary z-0 -translate-y-1/2 transition-all duration-500 rounded-full"
            style={{ left: '16.66%', width: `${((currentStep - 1) / 2) * 66.66}%` }}
          />

          {stepLabels.map((step) => {
            const status = getStepStatus(step.key);
            const isDone = status === 'COMPLETED' || status === 'ACTIVE';
            return (
              <div key={step.key} className="flex-1 flex flex-col items-center relative z-10 gap-2">
                <span className={cn(
                  'size-10 rounded-full flex items-center justify-center transition-all duration-300 bg-card',
                  isDone
                    ? 'border-2 border-primary bg-primary text-primary-foreground'
                    : 'border-2 border-[#d4d4d4] dark:border-[#354141] text-transparent'
                )}>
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

      <div className="flex-1 flex flex-col justify-start min-h-0">
        {currentStep === 1 && (
          <VerifyGuestStep
            reservation={reservation}
            onNext={handleNext}
            onBack={handleBack}
          />
        )}
        {currentStep === 2 && (
          <UploadIdStep
            reservation={reservation}
            preloadedGuest={preloadedGuest}
            initialFile={uploadedFile}
            initialPreview={uploadedPreview}
            initialFormData={idFormData}
            onSaveState={(file, preview, formData) => {
              setUploadedFile(file);
              setUploadedPreview(preview);
              setIdFormData(formData);
            }}
            onNext={handleNext}
            onBack={handleBack}
          />
        )}
        {currentStep === 3 && (
          <CompleteCheckInStep
            reservation={reservation}
            onComplete={onClose}
            onBack={handleBack}
          />
        )}
      </div>
    </div>
  );
}

