import crypto from 'crypto';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { escapeHtml } from './telegram.provider';

const API = 'https://api.telegram.org';

export const guestBotEnabled = Boolean(env.TELEGRAM_GUEST_BOT_TOKEN);
export const telegramPaymentsEnabled = Boolean(
  env.TELEGRAM_GUEST_BOT_TOKEN && env.TELEGRAM_GUEST_BOT_PROVIDER_TOKEN,
);

if (!telegramPaymentsEnabled)
  logger.warn(
    'Telegram payments disabled: set TELEGRAM_GUEST_BOT_TOKEN and TELEGRAM_GUEST_BOT_PROVIDER_TOKEN',
  );

// Telegram quotes currency in minor units; ETB has two decimals.
export const CURRENCY = 'ETB';
export const toMinorUnits = (amount: string | number) => Math.round(Number(amount) * 100);

// The floor is Telegram's, from currencies.json. The ceiling is the provider's own and is far
// lower than the 1,325,303.83 Telegram publishes for ETB; measured against the live token.
export const MIN_MINOR_UNITS = 13253;
export const MAX_MINOR_UNITS = 10000000;

async function call<T>(method: string, body: unknown): Promise<T> {
  const response = await fetch(`${API}/bot${env.TELEGRAM_GUEST_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  const payload = (await response.json()) as { ok: boolean; result?: T; description?: string };
  if (!payload.ok)
    throw new Error(`Telegram ${method} failed: ${payload.description ?? 'unknown'}`);
  return payload.result as T;
}

const money = (minor: number) => (minor / 100).toLocaleString('en-US');

function assertPayable(amount: number) {
  if (amount < MIN_MINOR_UNITS)
    throw new Error(
      `The smallest payment we can take in Telegram is ${money(MIN_MINOR_UNITS)} ETB`,
    );
  if (amount > MAX_MINOR_UNITS)
    throw new Error(
      `Telegram payments are capped at ${money(MAX_MINOR_UNITS)} ETB. ` +
        `Please shorten the stay or call the front desk to book it.`,
    );
}

export interface InvoiceInput {
  title: string;
  description: string;
  payload: string;
  amount: string;
  photoUrl?: string;
}

export const telegramPayments = {
  enabled: () => telegramPaymentsEnabled,

  // Opened with openInvoice so the guest never leaves Telegram. The payload comes back on
  // both the pre-checkout query and the successful payment.
  async createInvoiceLink(input: InvoiceInput) {
    const amount = toMinorUnits(input.amount);
    assertPayable(amount);

    return call<string>('createInvoiceLink', {
      title: input.title.slice(0, 32),
      description: input.description.slice(0, 255),
      payload: input.payload,
      provider_token: env.TELEGRAM_GUEST_BOT_PROVIDER_TOKEN,
      currency: CURRENCY,
      prices: [{ label: input.title.slice(0, 32), amount }],
      ...(input.photoUrl ? { photo_url: input.photoUrl } : {}),
      need_name: false,
      need_phone_number: false,
      need_email: false,
    });
  },

  async sendInvoice(chatId: number | string, input: InvoiceInput) {
    const amount = toMinorUnits(input.amount);
    assertPayable(amount);

    return call<{ message_id: number }>('sendInvoice', {
      chat_id: chatId,
      title: input.title.slice(0, 32),
      description: input.description.slice(0, 255),
      payload: input.payload,
      provider_token: env.TELEGRAM_GUEST_BOT_PROVIDER_TOKEN,
      currency: CURRENCY,
      prices: [{ label: input.title.slice(0, 32), amount }],
      ...(input.photoUrl ? { photo_url: input.photoUrl } : {}),
    });
  },

  editMessageText(chatId: number | string, messageId: number, text: string, replyMarkup?: unknown) {
    return call<unknown>('editMessageText', {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
  },

  // Telegram leaves the button spinning until this is answered.
  answerCallbackQuery(id: string, text?: string) {
    return call<boolean>('answerCallbackQuery', {
      callback_query_id: id,
      ...(text ? { text, show_alert: false } : {}),
    });
  },

  // Telegram cancels the payment unless this is answered within ten seconds.
  answerPreCheckoutQuery(id: string, ok: boolean, errorMessage?: string) {
    return call<boolean>('answerPreCheckoutQuery', {
      pre_checkout_query_id: id,
      ok,
      ...(ok ? {} : { error_message: errorMessage ?? 'That booking is no longer available' }),
    });
  },

  sendMessage(chatId: string | number, text: string, replyMarkup?: unknown) {
    if (!guestBotEnabled) return Promise.resolve(null);
    return call<unknown>('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
  },

  // Derived from the bot token rather than configured: one fewer variable to set wrong.
  webhookSecret: () =>
    crypto.createHash('sha256').update(env.TELEGRAM_GUEST_BOT_TOKEN).digest('hex').slice(0, 32),

  setWebhook(url: string) {
    return call<boolean>('setWebhook', {
      url,
      secret_token: telegramPayments.webhookSecret(),
      allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
      drop_pending_updates: false,
    });
  },

  deleteWebhook() {
    return call<boolean>('deleteWebhook', { drop_pending_updates: false });
  },

  getWebhookInfo() {
    return call<{ url: string }>('getWebhookInfo', {});
  },

  // The button beside the message box. Falls back to the command list without a public url.
  setChatMenuButton(webAppUrl?: string) {
    return call<boolean>('setChatMenuButton', {
      menu_button: webAppUrl
        ? { type: 'web_app', text: 'Book a room', web_app: { url: webAppUrl } }
        : { type: 'commands' },
    });
  },

  setMyCommands(commands: { command: string; description: string }[]) {
    return call<boolean>('setMyCommands', { commands });
  },

  escape: escapeHtml,
};
