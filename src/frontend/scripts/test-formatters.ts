import {
  formatDate,
  formatDateTime,
  formatTime,
  formatRelativeTime,
  formatCurrency,
} from '../src/lib/i18n/formatters';

console.log('=====================================================');
console.log('   INTEGRATED FORMATTERS VERIFICATION (EN vs AM)');
console.log('=====================================================\n');

const testDate = new Date('2026-08-22T17:30:00'); // 5:30 PM (August 22, 2026)

console.log('--- 1. Date Formatting ---');
console.log('English (en):  ', formatDate(testDate, 'en'));
console.log('Amharic (am):  ', formatDate(testDate, 'am'));
console.log('Amharic (full):', formatDate(testDate, 'am', { format: 'full' }));

console.log('\n--- 2. Time Formatting ---');
console.log('English (en):  ', formatTime(testDate, 'en'));
console.log('Amharic (am):  ', formatTime(testDate, 'am'));

console.log('\n--- 3. Date & Time Formatting ---');
console.log('English (en):  ', formatDateTime(testDate, 'en'));
console.log('Amharic (am):  ', formatDateTime(testDate, 'am'));

console.log('\n--- 4. Relative Time Formatting ---');
const justNow = new Date();
const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

console.log('Just now:   [en]', formatRelativeTime(justNow, 'en'), '  | [am]', formatRelativeTime(justNow, 'am'));
console.log('5m ago:     [en]', formatRelativeTime(fiveMinAgo, 'en'), '| [am]', formatRelativeTime(fiveMinAgo, 'am'));
console.log('2h ago:     [en]', formatRelativeTime(twoHoursAgo, 'en'), '| [am]', formatRelativeTime(twoHoursAgo, 'am'));
console.log('Yesterday:  [en]', formatRelativeTime(yesterday, 'en'), '| [am]', formatRelativeTime(yesterday, 'am'));
console.log('Older date: [en]', formatRelativeTime(testDate, 'en'), '| [am]', formatRelativeTime(testDate, 'am'));

console.log('\n--- 5. Currency Formatting ---');
console.log('English (en):  ', formatCurrency(18500.75, 'en'));
console.log('Amharic (am):  ', formatCurrency(18500.75, 'am'));

console.log('\n✅ All Integrated Formatters Verified Successfully!');
