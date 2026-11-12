import { ReservationStatus } from '@prisma/client';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { bookingService } from '../services/booking.service';
import { telegramPayments } from '../providers/telegram-payments.provider';
import { clearDraft, welcomeMarkup } from './guest-flow';
import { prettyDate } from './guest-calendar';

const e = telegramPayments.escape;

export const GUEST_COMMANDS = [
  { command: 'book', description: 'Book a room' },
  { command: 'rooms', description: 'See rooms and prices' },
  { command: 'bookings', description: 'My bookings' },
  { command: 'profile', description: 'My details' },
  { command: 'hotel', description: 'Where we are and how to reach us' },
  { command: 'cancel', description: 'Stop the booking I started' },
  { command: 'help', description: 'What this bot can do' },
];

export async function registerCommands() {
  await telegramPayments
    .setMyCommands(GUEST_COMMANDS)
    .then(() => logger.info(`Guest bot commands registered (${GUEST_COMMANDS.length})`))
    .catch((error) => logger.error('Could not register guest bot commands', error));

  const url = `${env.PUBLIC_BASE_URL}/app/index.html`;
  const webApp = url.startsWith('https://') ? url : undefined;

  await telegramPayments
    .setChatMenuButton(webApp)
    .then(() => logger.info(`Guest bot menu button set to ${webApp ?? 'the command list'}`))
    .catch((error) => logger.error('Could not set the guest bot menu button', error));
}

const WELCOME = [
  '<b>Hill Side Hotel</b>',
  '',
  'Book a room in a few taps. Pick your dates, choose a room and pay right here in Telegram.',
].join('\n');

const HELP = [
  '<b>What I can do</b>',
  '',
  '/book - pick dates and pay for a room',
  '/rooms - what we have and what it costs',
  '/bookings - the stays you have booked',
  '/profile - the details we hold for you',
  '/hotel - where we are and how to reach us',
  '/cancel - drop a booking you started but did not finish',
  '',
  'You can also tap the menu button to open the booking app.',
].join('\n');

const HOTEL = [
  '<b>Hill Side Hotel</b>',
  '',
  'Addis Ababa, Ethiopia',
  'Front desk: +251 11 000 0000',
  '',
  'Check in from 14:00, check out by 12:00.',
].join('\n');

const STATUS_LABEL: Partial<Record<ReservationStatus, string>> = {
  [ReservationStatus.PENDING]: 'awaiting payment',
  [ReservationStatus.CONFIRMED]: 'confirmed',
  [ReservationStatus.CHECKED_IN]: 'checked in',
  [ReservationStatus.CHECKED_OUT]: 'stayed',
};

async function myBookings(telegramUserId: string) {
  const bookings = await bookingService.bookingsForTelegram(telegramUserId);
  if (!bookings.length) return 'You have no bookings yet.\n\nTap /book to make one.';

  const lines = bookings.map((b) => {
    const nights = Math.round((+b.checkOut - +b.checkIn) / 86400000);
    return [
      `<b>${e(b.room.type.name)}</b>, room ${e(b.room.number)}`,
      `${prettyDate(b.checkIn.toISOString().slice(0, 10))} to ${prettyDate(
        b.checkOut.toISOString().slice(0, 10),
      )}, ${nights} night(s)`,
      `${b.totalAmount.toFixed(2)} ETB, ${STATUS_LABEL[b.status] ?? b.status.toLowerCase()}`,
      `Reference #${b.id}`,
    ].join('\n');
  });

  return `<b>Your bookings</b>\n\n${lines.join('\n\n')}`;
}

async function roomsOnOffer() {
  const types = await bookingService.roomTypesOnOffer();
  if (!types.length) return 'No rooms are listed right now.';

  const lines = types.map((t) =>
    [
      `<b>${e(t.name)}</b> from ${t.basePrice.toFixed(2)} ETB a night`,
      `Sleeps ${t.capacity}${t.description ? `. ${e(t.description)}` : ''}`,
    ].join('\n'),
  );

  return `<b>Our rooms</b>\n\n${lines.join('\n\n')}\n\nTap /book to check dates and prices.`;
}

async function myProfile(telegramUserId: string) {
  const guest = await bookingService.guestByTelegram(telegramUserId);
  if (!guest) return 'We do not have your details yet. They are saved the first time you book.';

  return [
    '<b>Your details</b>',
    '',
    `Name: ${e(guest.fullName)}`,
    `Phone: ${e(guest.phone)}`,
    guest.email ? `Email: ${e(guest.email)}` : null,
    '',
    'Booking again updates these.',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function handleCommand(chatId: number, text: string, telegramUserId: string) {
  // Telegram appends @thebot in groups.
  const command = text.trim().split(/[\s@]/)[0].toLowerCase();

  switch (command) {
    case '/start':
    case '/menu':
      await telegramPayments.sendMessage(chatId, WELCOME, welcomeMarkup());
      return true;

    case '/help':
      await telegramPayments.sendMessage(chatId, HELP, welcomeMarkup());
      return true;

    case '/book':
      await telegramPayments.sendMessage(chatId, WELCOME, welcomeMarkup());
      return true;

    case '/rooms':
      await telegramPayments.sendMessage(chatId, await roomsOnOffer(), welcomeMarkup());
      return true;

    case '/bookings':
      await telegramPayments.sendMessage(chatId, await myBookings(telegramUserId));
      return true;

    case '/profile':
      await telegramPayments.sendMessage(chatId, await myProfile(telegramUserId));
      return true;

    case '/hotel':
      await telegramPayments.sendMessage(chatId, HOTEL);
      return true;

    case '/cancel':
      clearDraft(chatId);
      await telegramPayments.sendMessage(
        chatId,
        'Dropped. Nothing was charged.\n\nTap /book to start again.',
        welcomeMarkup(),
      );
      return true;

    default:
      return false;
  }
}

export { WELCOME };
