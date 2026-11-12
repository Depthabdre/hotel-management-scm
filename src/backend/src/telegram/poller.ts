import { env } from '../config/env';
import { logger } from '../utils/logger';
import { handleUpdate, TelegramUpdate } from './router';

// TODO improvement: replace long polling with a webhook once the backend has a public HTTPS URL.
// Polling is used so the assistant works from localhost with no tunnel during development.
const TIMEOUT_SECONDS = 30;
const BACKOFF_MS = 5000;
// A single wedged update must never stall the queue behind it.
const HANDLER_TIMEOUT_MS = 120000;

function withTimeout<T>(work: Promise<T>, ms: number, label: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

let running = false;
let offset = 0;

async function fetchUpdates(): Promise<TelegramUpdate[]> {
  const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getUpdates`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      offset,
      timeout: TIMEOUT_SECONDS,
      allowed_updates: ['message'],
    }),
    // Long polling holds the socket open, so allow for that plus a margin before giving up.
    signal: AbortSignal.timeout((TIMEOUT_SECONDS + 15) * 1000),
  });

  if (!response.ok) throw new Error(`getUpdates failed with ${response.status}`);
  const body = (await response.json()) as { ok: boolean; result?: TelegramUpdate[] };
  return body.result ?? [];
}

async function loop() {
  while (running) {
    try {
      const updates = await fetchUpdates();
      for (const update of updates) {
        offset = update.update_id + 1;
        // One bad message must not stop the loop.
        await withTimeout(handleUpdate(update), HANDLER_TIMEOUT_MS, 'Update handler').catch((e) =>
          logger.error('Update handler failed', e),
        );
      }
    } catch (error) {
      logger.error('Telegram polling error', error);
      await new Promise((resolve) => setTimeout(resolve, BACKOFF_MS));
    }
  }
}

export function startTelegramPolling() {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_POLLING) return;
  if (running) return;

  running = true;
  logger.info('Telegram polling started');
  void loop();
}

export function stopTelegramPolling() {
  running = false;
}
