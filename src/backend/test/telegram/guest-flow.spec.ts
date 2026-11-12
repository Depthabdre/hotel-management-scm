import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { telegramPayments } from '../../src/providers/telegram-payments.provider';
import { handleCallback, welcomeMarkup, clearDraft } from '../../src/telegram/guest-flow';

jest.mock('../../src/providers/telegram-payments.provider', () => ({
  telegramPayments: {
    editMessageText: jest.fn().mockResolvedValue({}),
    sendMessage: jest.fn().mockResolvedValue({}),
    escape: (v: string) => v,
  },
}));

const edit = telegramPayments.editMessageText as jest.Mock;
const CHAT = 555001;
const suffix = Date.now();
const tag = `GF${suffix}`.slice(0, 10);

let roomId: number;

const iso = (offset: number) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

/** What the bot would have drawn on the last tap. */
const lastView = () => {
  const call = edit.mock.calls.at(-1);
  return { text: call?.[2] as string, keyboard: call?.[3] as { inline_keyboard: Button[][] } };
};

interface Button {
  text: string;
  callback_data?: string;
  web_app?: unknown;
}

const buttons = () => lastView().keyboard.inline_keyboard.flat();
const tap = (data: string) => handleCallback(CHAT, 1, 'Test Guest', data);

beforeAll(async () => {
  const room = await prisma.room.create({
    data: { number: tag, floor: 1, roomTypeId: await roomTypeId('Deluxe'), active: true },
  });
  roomId = room.id;
});

afterAll(async () => {
  clearDraft(CHAT);
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.$disconnect();
});

beforeEach(() => {
  edit.mockClear();
  clearDraft(CHAT);
});

describe('every button the bot draws is routed', () => {
  it('the welcome offers a callback the router understands', async () => {
    const start = welcomeMarkup()
      .inline_keyboard.flat()
      .find((b) => 'callback_data' in b) as Button;

    expect(start.callback_data).toBeDefined();
    await tap(start.callback_data!);

    // A dead route would render nothing at all, which is how this broke before.
    expect(edit).toHaveBeenCalled();
    expect(lastView().text).toMatch(/when do you arrive/i);
  });

  it('walks the whole conversation without a dead tap', async () => {
    await tap('step:dates');
    expect(lastView().text).toMatch(/when do you arrive/i);

    const day = buttons().find((b) => b.callback_data?.startsWith('k:'))!;
    await tap(day.callback_data!);
    expect(lastView().text).toMatch(/when do you leave/i);

    const out = buttons()
      .filter((b) => b.callback_data?.startsWith('k:'))
      .find((b) => !/[\u2460-\u2473\u3251-\u325f]/.test(b.text))!;
    await tap(out.callback_data!);
    // Picking the second date stays put so the guest can keep adjusting.
    expect(lastView().text).toMatch(/night/i);

    await tap('ok');
    expect(lastView().text).toMatch(/night/i);

    await tap('go');
    expect(lastView().text).toMatch(/how many guests/i);

    const guests = buttons().find((b) => b.callback_data?.startsWith('g:'))!;
    await tap(guests.callback_data!);
    expect(lastView().text).toMatch(/pick a room|nothing free/i);
  });

  it('every back button lands somewhere real', async () => {
    await tap('step:dates');
    await tap(`k:${iso(3)}`);
    await tap(`k:${iso(5)}`);

    for (const data of ['step:dates', 'step:review', 'step:guests']) {
      edit.mockClear();
      await tap(data);
      expect(edit).toHaveBeenCalled();
      expect(lastView().text.length).toBeGreaterThan(0);
    }
  });

  it('ignores the blank cells rather than redrawing on them', async () => {
    await tap('step:dates');
    edit.mockClear();

    await tap('x');
    expect(edit).not.toHaveBeenCalled();
  });

  it('recovers instead of going silent when a tap makes no sense', async () => {
    await tap('step:dates');
    edit.mockClear();

    await tap('totally:unknown');
    expect(edit).toHaveBeenCalled();
    expect(lastView().text).toMatch(/when do you arrive/i);
  });
});

describe('picking a stay', () => {
  it('leaves earlier days tappable so the arrival can be moved back', async () => {
    const from = iso(4);
    await tap('step:dates');
    await tap(`k:${from}`);

    const offered = buttons()
      .filter((b) => b.callback_data?.startsWith('k:'))
      .map((b) => b.callback_data!.slice(2));

    // Everything stays available, including the arrival, which restarts the stay.
    expect(offered).toContain(from);
    expect(offered.some((d) => d < from)).toBe(true);
    expect(offered.some((d) => d > from)).toBe(true);
  });

  it('marks the arrival that was already chosen', async () => {
    const from = iso(4);
    await tap('step:dates');
    await tap(`k:${from}`);

    // The chosen day becomes a circled digit, which is one character rather than two columns.
    expect(buttons().some((b) => /[\u2460-\u2473\u3251-\u325f]/.test(b.text))).toBe(true);
  });
});

describe('reviewing the stay before moving on', () => {
  const pickDates = async (from: string, to: string) => {
    await tap('step:dates');
    await tap(`k:${from}`);
    await tap(`k:${to}`);
  };

  const pickStay = async (from: string, to: string) => {
    await pickDates(from, to);
    await tap('ok');
  };

  it('spells the range out and counts the nights', async () => {
    await pickStay(iso(3), iso(6));

    expect(lastView().text).toMatch(/3 nights/);
    expect(lastView().text).toMatch(/to/);
  });

  it('says night rather than nights for a single one', async () => {
    await pickStay(iso(3), iso(4));
    expect(lastView().text).toMatch(/1 night\b/);
  });

  it('draws every night of the stay as chosen', async () => {
    await pickStay(iso(3), iso(6));

    const chosen = buttons().filter((b) =>
      /[\u2460-\u2473\u3251-\u325f\u2776-\u277e\u24ff]/.test(b.text),
    );
    // Arrival, departure and the nights between them.
    expect(chosen).toHaveLength(4);
  });

  it('keeps the stay tappable so it can be adjusted from here too', async () => {
    await pickStay(iso(3), iso(6));

    // A grid of days that ignores taps reads as broken, so they lead back to the picker.
    expect(buttons().some((b) => b.callback_data?.startsWith('k:'))).toBe(true);
    expect(buttons().some((b) => b.callback_data === 'go')).toBe(true);
    expect(buttons().some((b) => b.callback_data === 'step:dates')).toBe(true);
  });

  it('returns to the picker when a day is tapped on the confirm page', async () => {
    await pickStay(iso(3), iso(9));
    expect(lastView().text).toMatch(/6 nights/);

    await tap(`k:${iso(5)}`);

    expect(lastView().text).toMatch(/2 nights/);
    expect(lastView().keyboard.inline_keyboard.at(-1)![1].callback_data).toBe('ok');
  });

  it('marks the whole confirmed stay in one style', async () => {
    await pickStay(iso(3), iso(6));

    const solid = buttons().filter((b) => /[\u2776-\u277e\u24ff]/.test(b.text));
    expect(solid).toHaveLength(4);
  });

  it('only moves on when the guest confirms', async () => {
    await pickStay(iso(3), iso(6));
    expect(lastView().text).not.toMatch(/how many guests/i);

    await tap('go');
    expect(lastView().text).toMatch(/how many guests/i);
  });

  it('goes back to the picker with the stay intact rather than wiping it', async () => {
    await pickStay(iso(3), iso(6));
    await tap('step:dates');

    // Changing dates should mean adjusting them, not starting from nothing.
    expect(lastView().text).toMatch(/3 nights/);
    expect(buttons().some((b) => b.callback_data?.startsWith('k:'))).toBe(true);
  });

  it('comes back to the review from the guest step', async () => {
    await pickStay(iso(3), iso(6));
    await tap('go');
    await tap('step:review');

    expect(lastView().text).toMatch(/3 nights/);
  });
});

describe('adjusting the dates before moving on', () => {
  it('keeps a next button beside back from the very first screen', async () => {
    await tap('step:dates');
    const bottom = lastView().keyboard.inline_keyboard.at(-1)!;

    expect(bottom).toHaveLength(2);
    expect(bottom[0].text).toBe('Back');
    // Inert until there is a stay, and it says what is missing rather than sitting dead.
    expect(bottom[1].callback_data).toBe('x');
    expect(bottom[1].text).toMatch(/pick your arrival/i);
  });

  it('still refuses to move on with only an arrival', async () => {
    await tap('step:dates');
    await tap(`k:${iso(3)}`);
    const bottom = lastView().keyboard.inline_keyboard.at(-1)!;

    expect(bottom[1].callback_data).toBe('x');
    expect(bottom[1].text).toMatch(/pick your departure/i);
  });

  it('lets the departure be moved again and again without going back', async () => {
    await tap('step:dates');
    await tap(`k:${iso(3)}`);

    await tap(`k:${iso(6)}`);
    expect(lastView().text).toMatch(/3 nights/);

    await tap(`k:${iso(10)}`);
    expect(lastView().text).toMatch(/7 nights/);

    await tap(`k:${iso(4)}`);
    expect(lastView().text).toMatch(/1 night\b/);

    expect(lastView().keyboard.inline_keyboard.at(-1)![1].callback_data).toBe('ok');
  });

  it('starts again when a day on or before the arrival is tapped', async () => {
    await tap('step:dates');
    await tap(`k:${iso(6)}`);
    await tap(`k:${iso(9)}`);
    await tap(`k:${iso(2)}`);

    expect(lastView().text).toMatch(/and when do you leave/i);
    expect(lastView().keyboard.inline_keyboard.at(-1)![1].callback_data).toBe('x');
  });

  it('will not let a stay run past the limit the front desk allows', async () => {
    await tap('step:dates');
    await tap(`k:${iso(1)}`);
    await tap(`k:${iso(400)}`);

    expect(lastView().text).toMatch(/longer than 365 nights/i);
    expect(lastView().keyboard.inline_keyboard.at(-1)![1].callback_data).toBe('x');

    await tap('ok');
    expect(lastView().text).toMatch(/longer than 365 nights/i);
  });
});
