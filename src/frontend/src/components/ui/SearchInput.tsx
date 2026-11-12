'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  paramName?: string;
  debounceMs?: number;
  containerClassName?: string;
}

export function SearchInput({
  paramName = 'search',
  debounceMs = 300,
  placeholder = 'Search...',
  containerClassName,
  className,
  ...props
}: SearchInputProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const urlQuery = searchParams.get(paramName) || '';
  const [term, setTerm] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);

  // Sync state during render if URL query changed externally
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setTerm(urlQuery);
  }

  // Debounced URL param updater
  const updateUrlParam = useCallback(
    (val: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (val.trim()) {
        params.set(paramName, val.trim());
      } else {
        params.delete(paramName);
      }
      // Reset page to 1 whenever search query changes
      if (params.has('page')) {
        params.set('page', '1');
      }

      replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, pathname, replace, paramName]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== (searchParams.get(paramName) || '')) {
        updateUrlParam(term);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [term, debounceMs, updateUrlParam, searchParams, paramName]);

  const handleClear = () => {
    setTerm('');
    updateUrlParam('');
  };

  return (
    <div className={cn('relative flex items-center w-full max-w-sm', containerClassName)}>
      <Search className="absolute left-3.5 size-4 text-muted-foreground pointer-events-none" />
      <input
        type="text"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'h-10 w-full rounded-full border border-border/80 bg-card pl-10 pr-9 text-xs font-poppins text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all',
          className
        )}
        {...props}
      />
      {term && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-3 p-0.5 text-muted-foreground hover:text-foreground rounded-full transition-colors cursor-pointer"
          aria-label="Clear search"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
