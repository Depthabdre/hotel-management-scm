import { telegramPayments } from '../../src/providers/telegram-payments.provider';
import { enqueueGuestUpdate } from '../../src/telegram/guest-bot';
import { clearDraft } from '../../src/telegram/guest-flow';

jest.mock('../../src/providers/telegram-payments.provider', () => ({
  telegramPayments: {
    editMessageText: jest.fn(),
    sendMessage: jest.fn().mockResolvedValue({}),
    answerCallbackQuery: jest.fn().mockResolvedValue(true),
    answerPreCheckoutQuery: jest.fn().mockResolvedValue(true),
    escape: (v: string) => v,
  },
  guestBotEnabled: true,
}));

const edit = telegramPayments.editMessageText as jest.Mock;
const CHAT = 777001;

const dayIso = (offset: number) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

const tapUpdate = (id: number, data: string) => ({
  update_id: id,
  callback_query: {
    id: `q${id}`,
    data,
    from: { id: CHAT, first_name: 'Racer' },
    message: { message_id: 1, chat: { id: CHAT } },
  },
});

beforeEach(() => {
  edit.mockReset();
  clearDraft(CHAT);
});

describe('taps arriving faster than they render', () => {
  it('draws them in the order they were tapped, so a stale keyboard cannot win', async () => {
    const order: string[] = [];
    // The first render is deliberately the slow one, which is what used to overwrite the second.
    let call = 0;
    edit.mockImplementation((_c: number, _m: number, text: string) => {
      call += 1;
      const delay = call === 1 ? 40 : 0;
      return new Promise((resolve) =>
        setTimeout(() => {
          order.push(text);
          resolve({});
        }, delay),
      );
    });

    await Promise.all([
      enqueueGuestUpdate(tapUpdate(1, 'step:dates')),
      enqueueGuestUpdate(tapUpdate(2, `k:${dayIso(3)}`)),
      enqueueGuestUpdate(tapUpdate(3, `k:${dayIso(9)}`)),
    ]);

    expect(order).toHaveLength(3);
    expect(order[0]).toMatch(/when do you arrive/i);
    expect(order[1]).toMatch(/and when do you leave/i);
    // The last thing drawn is the last thing tapped.
    expect(order[2]).toMatch(/6 nights/);
  });

  it('shrinks the range when a nearer day is tapped after a far one', async () => {
    edit.mockResolvedValue({});

    await enqueueGuestUpdate(tapUpdate(10, 'step:dates'));
    await enqueueGuestUpdate(tapUpdate(11, `k:${dayIso(2)}`));
    await enqueueGuestUpdate(tapUpdate(12, `k:${dayIso(26)}`));
    await enqueueGuestUpdate(tapUpdate(13, `k:${dayIso(9)}`));

    const keyboard = edit.mock.calls.at(-1)![3] as {
      inline_keyboard: { text: string }[][];
    };
    const marked = keyboard.inline_keyboard.flat().filter((b) => /[①-⑳㉑-㉟]/.test(b.text));

    // Arrival plus seven nights, and nothing left over from the twenty six night range.
    expect(marked).toHaveLength(8);
    expect(edit.mock.calls.at(-1)![2]).toMatch(/7 nights/);
  });

  it('does not hold a pre checkout query behind a slow redraw', async () => {
    // Long enough that a queued pre checkout could not possibly beat it.
    edit.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve({}), 1500)));

    let redrawDone = false;
    const redraw = enqueueGuestUpdate(tapUpdate(20, 'step:dates')).then(() => {
      redrawDone = true;
    });

    await enqueueGuestUpdate({
      update_id: 21,
      pre_checkout_query: {
        id: 'pcq',
        invoice_payload: 'HMS-1-nope',
        total_amount: 1,
        currency: 'ETB',
      },
    });

    // Telegram gives ten seconds to answer, so it must not wait for the redraw ahead of it.
    expect(redrawDone).toBe(false);
    await redraw;
  });
});
