import { env } from '../config/env';
import { logger } from '../utils/logger';
import { bookingService } from '../services/booking.service';
import { telegramPayments, guestBotEnabled } from '../providers/telegram-payments.provider';
import {
  handleCallback,
  handleContact,
  clearDraft,
  welcomeMarkup,
  looksLikeAPhone,
} from './guest-flow';
import { handleCommand, registerCommands, WELCOME } from './guest-commands';

const TIMEOUT_SECONDS = 30;
const BACKOFF_MS = 5000;

interface PreCheckoutQuery {
  id: string;
  invoice_payload: string;
  total_amount: number;
  currency: string;
}

interface GuestUpdate {
  update_id: number;
  callback_query?: {
    id: string;
    data?: string;
    from: { id: number; first_name?: string; last_name?: string };
    message?: { message_id: number; chat: { id: number } };
  };
  message?: {
    chat: { id: number };
    text?: string;
    from?: { id: number; first_name?: string; last_name?: string };
    contact?: { phone_number: string; user_id?: number };
    successful_payment?: {
      invoice_payload: string;
      total_amount: number;
      currency: string;
      telegram_payment_charge_id: string;
      provider_payment_charge_id?: string;
    };
  };
  pre_checkout_query?: PreCheckoutQuery;
}

const nameOf = (who?: { first_name?: string; last_name?: string }) =>
  [who?.first_name, who?.last_name].filter(Boolean).join(' ') || 'Telegram guest';

// Telegram cancels the payment if this is not answered within ten seconds.
async function handlePreCheckout(query: PreCheckoutQuery) {
  try {
    const check = await bookingService.checkStillPayable(query.invoice_payload, query.total_amount);
    await telegramPayments.answerPreCheckoutQuery(query.id, check.ok, check.reason);
    if (!check.ok) logger.warn(`Pre-checkout rejected: ${check.reason}`);
  } catch (error) {
    logger.error('Pre-checkout check failed', error);
    await telegramPayments
      .answerPreCheckoutQuery(query.id, false, 'We could not confirm that booking, please retry')
      .catch(() => undefined);
  }
}

export async function handleGuestUpdate(update: GuestUpdate) {
  if (update.pre_checkout_query) return handlePreCheckout(update.pre_checkout_query);

  const query = update.callback_query;
  if (query) {
    // Only stops the spinner, so it runs alongside the render rather than ahead of it.
    const answered = telegramPayments.answerCallbackQuery(query.id).catch(() => undefined);
    if (query.data && query.message)
      await handleCallback(
        query.message.chat.id,
        query.message.message_id,
        nameOf(query.from),
        query.data,
      );
    await answered;
    return;
  }

  const message = update.message;
  if (!message) return;

  const paid = message.successful_payment;
  if (paid) {
    logger.info(`Telegram payment received for ${paid.invoice_payload}`);
    clearDraft(message.chat.id);
    await bookingService.settleTelegramPayment(
      paid.invoice_payload,
      paid.telegram_payment_charge_id,
    );
    return;
  }

  const from = String(message.from?.id ?? message.chat.id);

  if (message.text?.startsWith('/')) {
    const known = await handleCommand(message.chat.id, message.text, from);
    if (known) return;
  }

  if (message.contact) {
    await handleContact(
      message.chat.id,
      message.contact.phone_number,
      String(message.contact.user_id ?? from),
    );
    return;
  }

  if (message.text && looksLikeAPhone(message.text)) {
    await handleContact(message.chat.id, message.text.trim(), from);
    return;
  }

  await telegramPayments.sendMessage(message.chat.id, WELCOME, welcomeMarkup());
}

// One update at a time per chat: concurrent renders let an older keyboard overwrite a newer
// one. Pre-checkout skips the queue because it has ten seconds to answer.
const queues = new Map<number, Promise<unknown>>();

const chatOf = (update: GuestUpdate) =>
  update.callback_query?.message?.chat.id ?? update.message?.chat.id ?? 0;

export function enqueueGuestUpdate(update: GuestUpdate) {
  if (update.pre_checkout_query) return handleGuestUpdate(update);

  const chatId = chatOf(update);
  const queued = (queues.get(chatId) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => handleGuestUpdate(update));

  queues.set(chatId, queued);
  void queued
    .catch((e) => logger.error('Guest update failed', e))
    .finally(() => {
      if (queues.get(chatId) === queued) queues.delete(chatId);
    });

  return queued;
}

let running = false;
let offset = 0;

async function fetchUpdates(): Promise<GuestUpdate[]> {
  const response = await fetch(
    `https://api.telegram.org/bot${env.TELEGRAM_GUEST_BOT_TOKEN}/getUpdates`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offset,
        timeout: TIMEOUT_SECONDS,
        allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
      }),
      signal: AbortSignal.timeout((TIMEOUT_SECONDS + 15) * 1000),
    },
  );

  if (!response.ok) throw new Error(`Guest getUpdates failed with ${response.status}`);
  const body = (await response.json()) as { ok: boolean; result?: GuestUpdate[] };
  return body.result ?? [];
}

export const GUEST_WEBHOOK_PATH = '/api/v1/public/telegram/guest-webhook';

// Webhook when there is a public url, long polling otherwise. Telegram refuses getUpdates
// while a webhook is registered, so each mode clears the other.
export function startGuestBot() {
  if (!guestBotEnabled)
    return logger.warn('Guest bot disabled: set TELEGRAM_GUEST_BOT_TOKEN to take bookings');
  if (running) return;

  void registerCommands();

  const publicUrl = env.PUBLIC_BASE_URL;
  if (publicUrl.startsWith('https://')) {
    const url = `${publicUrl}${GUEST_WEBHOOK_PATH}`;
    void telegramPayments
      .setWebhook(url)
      .then(() => logger.info(`Guest bot webhook registered at ${url}`))
      .catch((e) => logger.error('Guest bot webhook registration failed', e));
    return;
  }

  running = true;
  void (async () => {
    // A leftover webhook makes every getUpdates return 409, so failing quietly hides the cause.
    await telegramPayments
      .deleteWebhook()
      .catch((e) => logger.error('Could not clear the existing guest bot webhook', e));
    logger.info('Guest bot polling for bookings and payments');
    while (running) {
      try {
        for (const update of await fetchUpdates()) {
          offset = update.update_id + 1;
          void enqueueGuestUpdate(update).catch(() => undefined);
        }
      } catch (error) {
        logger.error('Guest bot poll failed', error);
        await new Promise((r) => setTimeout(r, BACKOFF_MS));
      }
    }
  })();
}

export function stopGuestBot() {
  running = false;
}
