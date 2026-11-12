// frontend/src/lib/query-client.ts
import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { useToastStore } from '@/store/toast.store';
import { HmsError } from '@/types/error';
import { formatApiError } from '@/lib/i18n/formatters';

let lastGlobalQueryErrorTime = 0;
let lastGlobalQueryErrorMessage = '';

function getClientLocale(): string {
  if (typeof window !== 'undefined') {
    return window.location.pathname.startsWith('/am') ? 'am' : 'en';
  }
  return 'en';
}

function dispatchGlobalErrorToast(error: unknown) {
  if (!(error instanceof HmsError)) return;

  // Only route network disconnects or 5xx server failures to global toasts
  if (error.isNetworkError || error.status >= 500) {
    const locale = getClientLocale();
    const localizedMessage = formatApiError(error, locale);
    const now = Date.now();
    // Throttle burst query failures occurring within 600ms of each other
    if (now - lastGlobalQueryErrorTime < 600 && localizedMessage === lastGlobalQueryErrorMessage) {
      return;
    }
    lastGlobalQueryErrorTime = now;
    lastGlobalQueryErrorMessage = localizedMessage;

    useToastStore.getState().addToast(localizedMessage, 'error');
  }
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // cache for 5 minutes
      retry: (failureCount, error) => {
        // Do not retry on standard Client-side validation or Auth rejections (HTTP 4xx)
        if (error instanceof HmsError && error.status >= 400 && error.status < 500) {
          return false;
        }
        // Limit retries to 1 for generic server-side anomalies or connection drops
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      dispatchGlobalErrorToast(error);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      dispatchGlobalErrorToast(error);
    },
  }),
});