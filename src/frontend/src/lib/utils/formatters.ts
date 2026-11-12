// frontend/src/lib/utils/formatters.ts

/**
 * Safely formats a string-based decimal from the API into a human-readable currency string.
 * @param amount - The string decimal (e.g., "4000")
 * @param currency - The currency code (default: 'ETB')
 */
export function formatMoney(amount: string | undefined, currency: string = 'ETB'): string {
  if (!amount) return '0.00';

  // Convert string to number strictly for UI display formatting
  const numericAmount = Number(amount);

  if (isNaN(numericAmount)) return amount;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}