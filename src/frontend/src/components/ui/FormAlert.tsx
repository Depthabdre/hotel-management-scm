// src/components/ui/FormAlert.tsx
import React from 'react';
import { HmsError } from '@/types/error';
import { AlertCircle } from 'lucide-react';

interface FormAlertProps {
  error: HmsError | Error | null | undefined;
  fallbackMessage?: string;
}

export function FormAlert({ error, fallbackMessage }: FormAlertProps) {
  if (!error) return null;

  // Skip rendering inside the form layout if the error belongs in the Global Toast Layer
  if (error instanceof HmsError && (error.isNetworkError || error.status >= 500)) {
    return null;
  }

  // Extract displaying message based on type
  const displayMessage = error instanceof HmsError
    ? error.message
    : error.message || fallbackMessage || 'An unexpected error occurred.';

  // Consistent color values with direct design-token hex fallbacks
  const borderError = 'var(--border-error, #f87171)';
  const bgError = 'rgba(254, 202, 202, 0.3)';
  const textError = 'var(--badge-error-txt, #b91c1c)';

  return (
    <div
      className="flex items-start gap-3 p-4 rounded-[var(--radius-medium,12px)] animate-in fade-in slide-in-from-top-2 duration-200"
      style={{
        border: `1px solid ${borderError}`,
        backgroundColor: bgError
      }}
      role="alert"
    >
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: textError }} />
      <div className="flex-1 text-[14px] leading-normal text-[var(--foreground,#171717)] font-sans">
        <span className="font-semibold" style={{ color: textError }}>
          Error:{' '}
        </span>
        {displayMessage}
      </div>
    </div>
  );
}