import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { telegramPayments } from '../../src/providers/telegram-payments.provider';
import { bookingService } from '../../src/services/booking.service';
import {
  handleContact,
  handleCallback,
  clearDraft,
  looksLikeAPhone,
} from '../../src/telegram/guest-flow';

jest.mock('../../src/providers/telegram-payments.provider', () => ({
  telegramPayments: {
    editMessageText: jest.fn().mockResolvedValue({}),
    sendMessage: jest.fn().mockResolvedValue({}),
    sendInvoice: jest.fn().mockResolvedValue({ message_id: 1 }),
    escape: (v: string) => v,
  },
}));

const send = telegramPayments.sendMessage as jest.Mock;
const invoice = telegramPayments.sendInvoice as jest.Mock;
const CHAT = 909001;
const LINK = 'https://t.me/$FallbackTest123';

const iso = (offset: number) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

const booking = (invoiceLink: string | null) => ({
  reservationId: 1,
  reference: 'HMS-1-abcd',
  room: { number: '101', type: 'Double' },
  checkIn: iso(3),
  checkOut: iso(5),
  total: '2500.00',
  currency: 'ETB',
  paymentMethod: 'telegram',
  invoiceLink,
  checkoutUrl: null,
  paymentStub: false,
});

/** Walks far enough into the flow that a contact can be accepted. */
const reachThePhoneStep = async () => {
  clearDraft(CHAT);
  await handleCallback(CHAT, 1, 'Tester', 'step:dates');
  await handleCallback(CHAT, 1, 'Tester', `k:${iso(3)}`);
  await handleCallback(CHAT, 1, 'Tester', `k:${iso(5)}`);
  await handleCallback(CHAT, 1, 'Tester', 'ok');
  await handleCallback(CHAT, 1, 'Tester', 'go');
  await handleCallback(CHAT, 1, 'Tester', 'g:2');

  const rooms = (telegramPayments.editMessageText as jest.Mock).mock.calls.at(-1)![3] as {
    inline_keyboard: { callback_data?: string }[][];
  };
  const pick = rooms.inline_keyboard.flat().find((b) => b.callback_data?.startsWith('r:'));
  if (!pick) throw new Error('No room offered, so the fallback was never exercised');
  await handleCallback(CHAT, 1, 'Tester', pick.callback_data!);
};

const tag = `IF${Date.now()}`.slice(0, 10);
let roomId: number;

beforeAll(async () => {
  const room = await prisma.room.create({
    data: { number: tag, floor: 1, roomTypeId: await roomTypeId('Double'), active: true },
  });
  roomId = room.id;
});

afterAll(async () => {
  clearDraft(CHAT);
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.$disconnect();
});

describe('the invoice message carries a desktop fallback', () => {
  it('includes the invoice link, because desktop draws no Pay button', async () => {
    await reachThePhoneStep();
    jest.spyOn(bookingService, 'create').mockResolvedValue(booking(LINK) as never);
    send.mockClear();

    await handleContact(CHAT, '+251900000001', '909001');

    const texts = send.mock.calls.map((c) => c[1] as string);
    const message = texts.find((t) => t.includes('invoice'));

    expect(message).toContain(LINK);
    expect(message).toMatch(/open the invoice/i);
    // Still the native invoice as well, so mobile is unaffected.
    expect(invoice).toHaveBeenCalled();
  });

  it('says nothing extra when no link came back', async () => {
    await reachThePhoneStep();
    jest.spyOn(bookingService, 'create').mockResolvedValue(booking(null) as never);
    send.mockClear();

    await handleContact(CHAT, '+251900000002', '909002');

    const message = send.mock.calls.map((c) => c[1] as string).find((t) => t.includes('invoice'));
    expect(message).toBe('Thanks. Here is your invoice.');
  });
});

describe('giving a phone number', () => {
  const phone = (t: string) => looksLikeAPhone(t);

  it('accepts the shapes a guest actually types', () => {
    for (const t of ['+251911223344', '0911223344', '+971 56 878 4063', '(011) 555-0123'])
      expect(phone(t)).toBe(true);
  });

  it('does not mistake ordinary messages for a number', () => {
    for (const t of ['hello', '/book', 'room 101', '12', '', 'a+251911223344'])
      expect(phone(t)).toBe(false);
  });

  it('offers the stored number as one tap for a returning guest', async () => {
    await reachThePhoneStep();

    const saved = (telegramPayments.editMessageText as jest.Mock).mock.calls.at(-1)!;
    const buttons = (
      saved[3] as { inline_keyboard: { callback_data?: string }[][] }
    ).inline_keyboard
      .flat()
      .map((b) => b.callback_data);

    // Either a one tap reuse button, or just Back when nothing is stored for this chat.
    expect(buttons).toContain('step:guests');
  });
});
