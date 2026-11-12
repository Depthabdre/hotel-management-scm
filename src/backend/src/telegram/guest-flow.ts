import { env } from '../config/env';
import { logger } from '../utils/logger';
import { bookingService } from '../services/booking.service';
import { telegramPayments } from '../providers/telegram-payments.provider';
import {
  calendarKeyboard,
  datesBetween,
  parseIso,
  HORIZON_MONTHS,
  MAX_NIGHTS,
  nightsBetween,
  prettyDate,
  todayIso,
} from './guest-calendar';

// Inline keyboard booking, for guests who never open the Mini App. Drafts are in memory on
// purpose: nothing is reserved until the invoice, so a restart costs a few taps.
interface Draft {
  from?: string;
  to?: string;
  month?: string;
  guests?: number;
  roomId?: number;
  offered?: { id: number; number: string; type: { name: string }; total: string }[];
  roomLabel?: string;
  total?: string;
  fullName: string;
  updatedAt: number;
}

const drafts = new Map<number, Draft>();
const DRAFT_TTL_MS = 60 * 60 * 1000;

function draftFor(chatId: number, fullName: string) {
  const existing = drafts.get(chatId);
  if (existing && Date.now() - existing.updatedAt < DRAFT_TTL_MS) {
    existing.updatedAt = Date.now();
    return existing;
  }
  const fresh: Draft = { fullName, updatedAt: Date.now() };
  drafts.set(chatId, fresh);
  return fresh;
}

const horizonEnd = () => {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + HORIZON_MONTHS);
  return d.toISOString().slice(0, 10);
};

const rows = <T>(items: T[], perRow: number) =>
  items.reduce<T[][]>((acc, item, i) => {
    if (i % perRow === 0) acc.push([]);
    acc[acc.length - 1].push(item);
    return acc;
  }, []);

const button = (text: string, data: string) => ({ text, callback_data: data });
const backTo = (data: string) => button('Back', data);

// One screen for the whole stay, so the guest can keep adjusting without going back.
function askDates(draft: Draft) {
  const { from, to } = draft;

  const nights = from && to ? nightsBetween(from, to) : 0;
  // Caught here rather than by the API, while the guest can still fix it.
  const tooLong = nights > MAX_NIGHTS;

  const heading = !from
    ? '<b>When do you arrive?</b>'
    : !to
      ? `Arriving <b>${prettyDate(from)}</b>\n\n<b>And when do you leave?</b>`
      : tooLong
        ? `<b>${prettyDate(from)} to ${prettyDate(to)}</b>\n${nights} nights\n\n` +
          `That is longer than ${MAX_NIGHTS} nights. Pick an earlier departure.`
        : `<b>${prettyDate(from)} to ${prettyDate(to)}</b>\n` +
          `${nights} night${nights === 1 ? '' : 's'}\n\n` +
          `Tap another day to change it, or Next to carry on.`;

  const next =
    to && !tooLong
      ? button('Next', 'ok')
      : // Never a dead control: the button says what is still missing.
        button(
          tooLong ? 'Stay is too long' : from ? 'Pick your departure' : 'Pick your arrival',
          'x',
        );

  const grid = calendarKeyboard({
    month: draft.month ?? from?.slice(0, 7),
    minDate: todayIso(),
    maxDate: horizonEnd(),
    marked: from && to ? datesBetween(from, to) : from ? [from] : [],
    backTo: 'step:start',
  }).inline_keyboard.slice(0, -1);

  return {
    text: heading,
    markup: { inline_keyboard: [...grid, [button('Back', 'step:start'), next]] },
  };
}

function reviewStay(draft: Draft) {
  const from = draft.from!;
  const to = draft.to!;
  const nights = nightsBetween(from, to);

  return {
    text:
      `<b>${prettyDate(from)} to ${prettyDate(to)}</b>\n` +
      `${nights} night${nights === 1 ? '' : 's'}\n\n` +
      `Check in from 14:00, check out by 12:00.`,
    markup: {
      inline_keyboard: [
        ...calendarKeyboard({
          month: from.slice(0, 7),
          minDate: from,
          maxDate: to,
          marked: datesBetween(from, to),
          onlyMarked: true,
          readOnly: true,
          confirmed: true,
          backTo: 'step:dates',
        }).inline_keyboard.slice(0, -1),
        [button('Change dates', 'step:dates'), button('Confirm', 'go')],
      ],
    },
  };
}

function askGuests(draft: Draft) {
  const choices = [1, 2, 3, 4, 5, 6].map((g) =>
    button(g === 1 ? '1 guest' : `${g} guests`, `g:${g}`),
  );

  return {
    text:
      `<b>${prettyDate(draft.from!)}</b> to <b>${prettyDate(draft.to!)}</b>, ` +
      `${nightsBetween(draft.from!, draft.to!)} night(s)\n\n<b>How many guests?</b>`,
    markup: { inline_keyboard: [...rows(choices, 3), [backTo('step:review')]] },
  };
}

async function askRoom(draft: Draft) {
  const { rooms } = await bookingService.availability({
    from: parseIso(draft.from!),
    to: parseIso(draft.to!),
    adults: draft.guests!,
    children: 0,
  } as Parameters<typeof bookingService.availability>[0]);

  draft.offered = rooms;
  const nights = nightsBetween(draft.from!, draft.to!);

  if (!rooms.length)
    return {
      text:
        `Nothing free for <b>${draft.guests}</b> guest(s) from ` +
        `<b>${prettyDate(draft.from!)}</b> to <b>${prettyDate(draft.to!)}</b>.\n\n` +
        `Try different dates.`,
      markup: { inline_keyboard: [[backTo('step:dates')]] },
    };

  // One entry per type, so the guest is not asked to choose a door number.
  const seen = new Set<string>();
  const choices = [];
  for (const room of rooms) {
    if (seen.has(room.type.name)) continue;
    seen.add(room.type.name);
    choices.push(
      button(`${room.type.name} - ${Number(room.total).toLocaleString()} ETB`, `r:${room.id}`),
    );
    if (choices.length === 6) break;
  }

  return {
    text:
      `<b>${prettyDate(draft.from!)}</b> to <b>${prettyDate(draft.to!)}</b>, ` +
      `${nights} night(s), ${draft.guests} guest(s)\n\n<b>Pick a room</b>\n` +
      `Prices are for the whole stay.`,
    markup: { inline_keyboard: [...choices.map((c) => [c]), [backTo('step:guests')]] },
  };
}

function askPhone(draft: Draft, saved?: string | null) {
  return {
    text:
      `<b>${draft.roomLabel}</b>\n${prettyDate(draft.from!)} to ${prettyDate(draft.to!)}, ` +
      `${nightsBetween(draft.from!, draft.to!)} night(s)\n<b>${draft.total} ETB</b>\n\n` +
      `<b>How can the front desk reach you?</b>\n` +
      (saved ? `Tap your number below, or type a different one.` : `Type your number or share it.`),
    markup: {
      // A returning guest pays in one tap; the reply keyboard below is for everyone else.
      inline_keyboard: [
        ...(saved ? [[button(`Use ${saved}`, 'ph')]] : []),
        [backTo('step:guests')],
      ],
    },
  };
}

/** Private chats use the account id as the chat id, which is what the guest is keyed on. */
const savedPhoneFor = async (chatId: number) =>
  (await bookingService.guestByTelegram(String(chatId)))?.phone ?? null;

// Anything that reads as a phone number is accepted, so typing one works as well as sharing.
// Shape alone lets junk through, so the digits are counted against the E.164 range too.
export const looksLikeAPhone = (text: string) => {
  const trimmed = text.trim();
  if (!/^\+?[\d(][\d\s()-]{5,19}$/.test(trimmed)) return false;

  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

const contactKeyboard = {
  keyboard: [[{ text: 'Share my number', request_contact: true }]],
  input_field_placeholder: 'or type your number',
  resize_keyboard: true,
  one_time_keyboard: true,
};

export const bookInChat = button('Book here in chat', 'step:dates');

export function miniAppButton() {
  const url = `${env.PUBLIC_BASE_URL}/app/index.html`;
  return url.startsWith('https://') ? [{ text: 'Open the booking app', web_app: { url } }] : null;
}

export function welcomeMarkup() {
  const mini = miniAppButton();
  return { inline_keyboard: [...(mini ? [mini] : []), [bookInChat]] };
}

export async function handleCallback(
  chatId: number,
  messageId: number,
  fullName: string,
  data: string,
) {
  const draft = draftFor(chatId, fullName);
  const [kind, value] = data.split(':');

  let view: { text: string; markup: unknown } | null = null;

  if (kind === 'x') return;

  if (kind === 'c') {
    draft.month = value;
    view = askDates(draft);
  } else if (kind === 'step' && (value === 'start' || value === 'dates')) {
    draft.month = undefined;
    view = askDates(draft);
  } else if (kind === 'k') {
    // A later day sets the departure, an earlier one starts again.
    if (draft.from && value > draft.from) {
      draft.to = value;
    } else {
      draft.from = value;
      draft.to = undefined;
    }
    draft.month = value.slice(0, 7);
    view = askDates(draft);
  } else if (kind === 'ph') {
    const saved = await savedPhoneFor(chatId);
    if (saved) return handleContact(chatId, saved, String(chatId));
    view = askPhone(draft);
  } else if (kind === 'ok') {
    const nights = draft.from && draft.to ? nightsBetween(draft.from, draft.to) : 0;
    view = nights > 0 && nights <= MAX_NIGHTS ? reviewStay(draft) : askDates(draft);
  } else if (kind === 'go') {
    view = draft.from && draft.to ? askGuests(draft) : askDates(draft);
  } else if (kind === 'step' && value === 'review') {
    view = draft.from && draft.to ? reviewStay(draft) : askDates(draft);
  } else if (kind === 'step' && value === 'guests') {
    view = draft.from && draft.to ? askGuests(draft) : askDates(draft);
  } else if (kind === 'g') {
    if (!draft.from || !draft.to) {
      view = askDates(draft);
    } else {
      draft.guests = Number(value);
      view = await askRoom(draft);
    }
  } else if (kind === 'r' && draft.from && draft.to && draft.guests) {
    // Priced when the list was drawn, so picking one does not query availability again.
    const chosen = draft.offered?.find((r) => r.id === Number(value));
    if (!chosen) {
      view = await askRoom(draft);
    } else {
      draft.roomId = chosen.id;
      draft.roomLabel = `${chosen.type.name}, room ${chosen.number}`;
      draft.total = Number(chosen.total).toFixed(2);
      view = askPhone(draft, await savedPhoneFor(chatId));
    }
  }

  // An unmatched tap would look like a dead button.
  if (!view) view = askDates(draft);

  // Editing fails on a deleted or old message, so fall back rather than leaving a dead keyboard.
  await telegramPayments
    .editMessageText(chatId, messageId, view.text, view.markup)
    .catch(() => telegramPayments.sendMessage(chatId, view!.text, view!.markup));

  // Sent after the card, not alongside it, or the prompt can arrive first.
  if (draft.roomId && data.startsWith('r:'))
    await telegramPayments.sendMessage(
      chatId,
      'Share your number with the button below, or just type it.',
      contactKeyboard,
    );
}

export async function handleContact(chatId: number, phone: string, telegramUserId: string) {
  const draft = drafts.get(chatId);
  if (!draft?.roomId) {
    await telegramPayments.sendMessage(chatId, 'Start a booking first.', welcomeMarkup());
    return;
  }

  try {
    const booking = await bookingService.create(
      {
        from: parseIso(draft.from!),
        to: parseIso(draft.to!),
        roomId: draft.roomId,
        adults: draft.guests!,
        children: 0,
        fullName: draft.fullName,
        phone,
      } as Parameters<typeof bookingService.create>[0],
      { telegramUserId },
    );

    // Telegram Desktop draws no invoice message, so the same invoice goes out as a link too.
    // One invoice either way, so a guest who uses both cannot be charged twice.
    const link = booking.invoiceLink
      ? `\n\n<a href="${booking.invoiceLink}">Open the invoice</a>`
      : '';

    await telegramPayments.sendMessage(chatId, `Thanks. Here is your invoice.${link}`, {
      remove_keyboard: true,
    });

    await telegramPayments.sendInvoice(chatId, {
      title: `Room ${booking.room.number}`,
      description: `${booking.room.type}, ${nightsBetween(draft.from!, draft.to!)} night(s), ${booking.checkIn} to ${booking.checkOut}`,
      payload: booking.reference,
      amount: booking.total,
    });

    drafts.delete(chatId);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong';
    logger.error('Chat booking failed', error);
    await telegramPayments.sendMessage(
      chatId,
      `<b>That did not work</b>\n${telegramPayments.escape(message)}`,
      welcomeMarkup(),
    );
  }
}

export function clearDraft(chatId: number) {
  drafts.delete(chatId);
}
