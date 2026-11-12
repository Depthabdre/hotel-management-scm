import {
  gregorianToJdn,
  jdnToEthiopian,
  ethiopianToJdn,
  jdnToGregorian,
  toEthiopianDate,
  toEthiopianTime,
  formatEthiopianDate,
} from '../src/lib/i18n/ethiopianDate';

console.log('=====================================================');
console.log('   ETHIOPIAN CALENDAR & TIME SYSTEM VERIFICATION');
console.log('=====================================================\n');

// 1. Core Date Conversion Test (User's explicit example: August 2026 -> Nehase 2018)
console.log('1. User Explicit Test Case: August 22, 2026');
const aug22 = new Date('2026-08-22T17:30:00');
const ethAug22 = toEthiopianDate(aug22);
if (!ethAug22) {
  console.error('   ❌ FAIL: toEthiopianDate returned null');
  process.exit(1);
}
console.log('   Input Gregorian:   Aug 22, 2026');
console.log(`   Ethiopian Result:  ${ethAug22.day} ${ethAug22.monthName} ${ethAug22.year}`);
console.log(`   Formatted (short): ${formatEthiopianDate(aug22, { format: 'short' })}`);
console.log(`   Formatted (full):  ${formatEthiopianDate(aug22, { format: 'full' })}`);
if (ethAug22.monthName === 'ነሐሴ' && ethAug22.year === 2018 && ethAug22.day === 16) {
  console.log('   ✅ PASS: August 22, 2026 is exactly 16 ነሐሴ 2018!\n');
} else {
  console.error('   ❌ FAIL: Incorrect conversion!\n');
  process.exit(1);
}

// 2. Ethiopian 12-Hour Time System Test (5:30 PM -> 11:30 ከሰዓት)
console.log('2. User Explicit Time Case: 5:30 PM (17:30)');
const ethTime530 = toEthiopianTime(aug22);
console.log('   Input Western:     5:30 PM (17:30)');
console.log(`   Ethiopian Result:  ${ethTime530.formatted}`);
if (ethTime530.hour === 11 && ethTime530.minute === 30 && ethTime530.period === 'ከሰዓት') {
  console.log('   ✅ PASS: 5:30 PM is 11:30 ከሰዓት!\n');
} else {
  console.error('   ❌ FAIL: Incorrect time conversion!\n');
  process.exit(1);
}

// 3. Full 24-Hour Cycle Time Period Checks
console.log('3. Complete 24-Hour Cycle & Cultural Periods Test:');
const timeCases = [
  { time: '2026-08-22T06:00:00', expectedHour: 12, expectedPeriod: 'ጠዋት', label: '6:00 AM (Dawn)' },
  { time: '2026-08-22T07:15:00', expectedHour: 1, expectedPeriod: 'ጠዋት', label: '7:15 AM (Morning)' },
  { time: '2026-08-22T11:59:00', expectedHour: 5, expectedPeriod: 'ጠዋት', label: '11:59 AM (Late Morning)' },
  { time: '2026-08-22T12:00:00', expectedHour: 6, expectedPeriod: 'ከሰዓት', label: '12:00 PM (Midday)' },
  { time: '2026-08-22T14:30:00', expectedHour: 8, expectedPeriod: 'ከሰዓት', label: '2:30 PM (Afternoon)' },
  { time: '2026-08-22T17:30:00', expectedHour: 11, expectedPeriod: 'ከሰዓት', label: '5:30 PM (Sunset / Late Afternoon)' },
  { time: '2026-08-22T19:00:00', expectedHour: 1, expectedPeriod: 'ማታ', label: '7:00 PM (Night)' },
  { time: '2026-08-22T23:45:00', expectedHour: 5, expectedPeriod: 'ማታ', label: '11:45 PM (Late Night)' },
  { time: '2026-08-22T00:00:00', expectedHour: 6, expectedPeriod: 'ሌሊት', label: '12:00 AM (Midnight)' },
  { time: '2026-08-22T03:30:00', expectedHour: 9, expectedPeriod: 'ሌሊት', label: '3:30 AM (Pre-dawn)' },
  { time: '2026-08-22T05:59:00', expectedHour: 11, expectedPeriod: 'ሌሊት', label: '5:59 AM (Before Dawn)' },
];

timeCases.forEach(tc => {
  const d = new Date(tc.time);
  const res = toEthiopianTime(d);
  console.log(`   - ${tc.label.padEnd(35)} -> ${res.formatted.padEnd(16)} (Expected: ${tc.expectedHour}:xx ${tc.expectedPeriod})`);
  if (res.hour !== tc.expectedHour || res.period !== tc.expectedPeriod) {
    console.error(`     ❌ FAIL for ${tc.label}`);
    process.exit(1);
  }
});
console.log('   ✅ PASS: All 24-hour cycle periods matched exactly!\n');

// 4. Ethiopian New Year & Leap Year Tests
console.log('4. Calendar Boundary & New Year Tests:');
const sep11 = new Date('2026-09-11T00:00:00');
const ethNewYear = toEthiopianDate(sep11);
if (!ethNewYear) {
  console.error('   ❌ FAIL: toEthiopianDate returned null for New Year');
  process.exit(1);
}
console.log(`   - Sep 11, 2026 (Enkutatash New Year) -> ${ethNewYear.day} ${ethNewYear.monthName} ${ethNewYear.year}`);
if (ethNewYear.day === 1 && ethNewYear.monthName === 'መስከረም' && ethNewYear.year === 2019) {
  console.log('   ✅ PASS: New Year is 1 መስከረም 2019!\n');
} else {
  console.error('   ❌ FAIL: Incorrect New Year conversion!\n');
  process.exit(1);
}

// 5. Bidirectional JDN Inversion Test
console.log('5. Bidirectional Inversion Test (Gregorian -> Ethiopian -> Gregorian):');
for (let year = 2020; year <= 2030; year += 2) {
  for (let month = 1; month <= 12; month += 3) {
    const day = 15;
    const jdn = gregorianToJdn(year, month, day);
    const eth = jdnToEthiopian(jdn);
    const ethJdn = ethiopianToJdn(eth.year, eth.month, eth.day);
    const gregBack = jdnToGregorian(ethJdn);
    if (gregBack.year !== year || gregBack.month !== month || gregBack.day !== day) {
      console.error(`   ❌ Inversion failed for ${year}-${month}-${day}`);
      process.exit(1);
    }
  }
}
console.log('   ✅ PASS: 100% mathematical round-trip consistency across multiple years!\n');

console.log('=====================================================');
console.log('🎉 ALL ETHIOPIAN CALENDAR & TIME TESTS PASSED 100%!');
console.log('=====================================================');
