import { env } from '../config/env';
import { logger } from '../utils/logger';

const enabled = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);

// Sends no-op when unconfigured, so say so once rather than failing silently
if (!enabled) {
  logger.warn('Telegram disabled: set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to enable alerts');
}

export const TelegramTopic = {
  HOUSEKEEPING: env.TELEGRAM_TOPIC_HOUSEKEEPING,
  FRONT_DESK: env.TELEGRAM_TOPIC_FRONT_DESK,
  BILLING: env.TELEGRAM_TOPIC_BILLING,
  ADMIN: env.TELEGRAM_TOPIC_ADMIN,
} as const;

export type TelegramTopicKey = keyof typeof TelegramTopic;

export interface TelegramNotification {
  title: string;
  body: string;
  link?: string | null;
  mentions?: string[];
  topic?: TelegramTopicKey;
}

// Guest names, notes, and transcripts reach this text, so escape before using parse_mode HTML.
export function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const escape = escapeHtml;

export async function sendTelegramNotification({
  title,
  body,
  link,
  mentions = [],
  topic,
}: TelegramNotification) {
  if (!enabled) return;

  const url = link ? `\n${env.FRONTEND_URL}${link}` : '';
  const who = mentions.length ? `${mentions.map((name) => `@${name}`).join(' ')}\n` : '';
  const text = `${who}<b>${escape(title)}</b>\n${escape(body)}${url}`;

  const threadId = topic ? TelegramTopic[topic] : '';

  const response = await send(text, threadId);
  if (response.ok) return logger.info(`Telegram notification sent: ${title}`);

  // A renamed or deleted topic must not swallow the alert, so fall back to the general topic.
  if (threadId) {
    const retry = await send(text, '');
    if (retry.ok) return logger.warn(`Telegram topic ${threadId} unavailable, sent to general`);
  }

  throw new Error(`Telegram sendMessage failed with ${response.status}`);
}

const REQUEST_TIMEOUT_MS = 20000;

const tgFetch = (url: string, init: RequestInit = {}) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

const api = (method: string) => `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`;

// typing, record_voice, upload_voice. Telegram clears it after ~5s or on the next message.
export async function sendChatAction(chatId: string, action: string) {
  if (!enabled) return;
  await tgFetch(api('sendChatAction'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, action }),
  }).catch(() => undefined);
}

export async function downloadTelegramFile(fileId: string): Promise<Buffer> {
  const lookup = await tgFetch(api('getFile'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId }),
  });

  const body = (await lookup.json()) as { ok: boolean; result?: { file_path?: string } };
  const path = body.result?.file_path;
  if (!path) throw new Error('Telegram did not return a file path');

  const file = await tgFetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${path}`);
  if (!file.ok) throw new Error(`Telegram file download failed with ${file.status}`);

  return Buffer.from(await file.arrayBuffer());
}

export async function sendTelegramVoice(chatId: string, mp3: Buffer, caption?: string) {
  if (!enabled) return;

  const form = new FormData();
  form.append('chat_id', chatId);
  form.append('audio', new Blob([new Uint8Array(mp3)], { type: 'audio/mpeg' }), 'reply.mp3');
  form.append('title', 'Assistant reply');
  if (caption) form.append('caption', caption.slice(0, 1000));

  const response = await tgFetch(api('sendAudio'), { method: 'POST', body: form });
  if (!response.ok) throw new Error(`Telegram sendAudio failed with ${response.status}`);
}

const TELEGRAM_MAX_CHARS = 4096;

// Telegram rejects an empty message and anything past 4096 characters, either of which would
// look like the bot silently ignoring the user.
export async function sendTelegramReply(chatId: string, text: string, html = false) {
  if (!enabled) return;

  const body = text.trim() || 'I had nothing to say to that.';

  for (let i = 0; i < body.length; i += TELEGRAM_MAX_CHARS) {
    const chunk = body.slice(i, i + TELEGRAM_MAX_CHARS);
    const response = await tgFetch(api('sendMessage'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: chunk,
        disable_web_page_preview: true,
        ...(html ? { parse_mode: 'HTML' } : {}),
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Telegram reply failed with ${response.status}: ${detail.slice(0, 200)}`);
    }
  }
}

function send(text: string, threadId: string) {
  return tgFetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(threadId ? { message_thread_id: Number(threadId) } : {}),
    }),
  });
}
