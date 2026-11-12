import React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ActionSuccessCardProps {
  title: string;
  description: React.ReactNode;
  buttonText: string;
  onButtonClick: () => void;
  imageSrc?: string;
  className?: string;
}

export function ActionSuccessCard({
  title,
  description,
  buttonText,
  onButtonClick,
  imageSrc,
  className,
}: ActionSuccessCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center w-full max-w-xl mx-auto bg-card rounded-[var(--radius-large)] border border-border/70 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300',
        className
      )}
    >
      {imageSrc && (
        <div className="w-full h-48 sm:h-64 relative bg-card flex items-center justify-center p-4 shrink-0">
          <Image
            src={imageSrc}
            alt="Success Illustration"
            fill
            className="object-contain p-2"
            priority
          />
        </div>
      )}
      <div className="flex flex-col items-center justify-center p-6 sm:p-8 sm:pt-0 text-center gap-6 w-full max-w-md mx-auto">
        <div className="flex flex-col items-center text-center gap-2.5 w-full">
          <h2 className="text-sm xs:text-base sm:text-lg md:text-xl font-semibold text-foreground font-poppins text-center leading-snug whitespace-nowrap tracking-tight">
            {title}
          </h2>
          <div className="text-sm text-muted-foreground text-center leading-relaxed font-poppins max-w-sm">
            {description}
          </div>
        </div>
        <Button
          onClick={onButtonClick}
          className="w-full h-11 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-sm transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs cursor-pointer"
        >
          {buttonText}
        </Button>
      </div>
    </div>
  );
}

