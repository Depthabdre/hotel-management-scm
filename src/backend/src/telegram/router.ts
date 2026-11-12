import { logger } from '../utils/logger';
import { assistantService } from '../services/assistant.service';
import { QuotaExhaustedError } from '../providers/llm';
import { sttService } from '../services/stt.service';
import { resolveStaff } from '../services/telegram-identity.service';
import { ttsProvider } from '../providers/tts.provider';
import {
  downloadTelegramFile,
  escapeHtml,
  sendChatAction,
  sendTelegramReply,
  sendTelegramVoice,
} from '../providers/telegram.provider';

interface TelegramAudio {
  file_id: string;
  file_size?: number;
  mime_type?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    voice?: TelegramAudio;
    audio?: TelegramAudio;
    chat: { id: number; type: string };
    from?: { id: number; username?: string; is_bot?: boolean };
  };
}

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

const HELP = [
  'I answer questions about the hotel using live data. Send a voice note and I reply with audio too.',
  '',
  'Try:',
  'How many rooms are free tonight',
  'Who is arriving today',
  'Any pending housekeeping tasks',
  'Raise a cleaning task for room 301',
  '',
  '/whoami shows how I have identified you.',
].join('\n');

export async function handleUpdate(update: TelegramUpdate) {
  const message = update.message;
  if (!message || message.from?.is_bot) return;

  // Group traffic is broadcast only. The assistant is a private conversation.
  if (message.chat.type !== 'private') return;

  const chatId = String(message.chat.id);
  const caller = await resolveStaff({ chatId, username: message.from?.username });

  if (!caller) {
    await sendTelegramReply(
      chatId,
      'I do not recognise this Telegram account. Ask an administrator to add your Telegram username to your staff profile.',
    );
    return;
  }

  const voice = message.voice ?? message.audio;
  const text = message.text?.trim();

  if (text?.startsWith('/')) {
    const command = text.split(/\s+/)[0].split('@')[0];
    if (command === '/start') return sendTelegramReply(chatId, `Hello ${caller.name}. ${HELP}`);
    if (command === '/help') return sendTelegramReply(chatId, HELP);
    if (command === '/whoami')
      return sendTelegramReply(
        chatId,
        `${caller.name}, role ${caller.role}, user id ${caller.id}.`,
      );
    return sendTelegramReply(chatId, `Unknown command. ${HELP}`);
  }

  if (!assistantService.available())
    return sendTelegramReply(chatId, 'The assistant is not configured right now.');

  let question = text;

  if (voice) {
    if (!sttService.available())
      return sendTelegramReply(chatId, 'Voice notes are not enabled. Send text instead.');
    if ((voice.file_size ?? 0) > MAX_AUDIO_BYTES)
      return sendTelegramReply(chatId, 'That voice note is too long. Keep it under 20MB.');

    try {
      await sendChatAction(chatId, 'typing');
      const audio = await downloadTelegramFile(voice.file_id);
      question = await sttService.transcribe(audio);
    } catch (error) {
      logger.error('Transcription failed', error);
      return sendTelegramReply(
        chatId,
        'I could not make out that voice note. Try again or type it.',
      );
    }

    if (!question) return sendTelegramReply(chatId, 'That voice note sounded empty.');

    await sendTelegramReply(
      chatId,
      `I heard:\n<i>${escapeHtml(question)}</i>\n\nOne moment, the voice reply is on the way.`,
      true,
    );
  }

  if (!question) return;

  try {
    await sendChatAction(chatId, 'typing');
    const reply = await assistantService.ask(caller, question, Boolean(voice));

    // Mirror the modality. Text questions stay text so replies are not narrated unasked.
    if (voice) await speakReply(chatId, reply);
    else await sendTelegramReply(chatId, reply);
  } catch (error) {
    logger.error('Assistant failed', error);
    await sendTelegramReply(chatId, failureNotice(error), true).catch((e) =>
      logger.error('Could not deliver the failure notice', e),
    );
  }
}

// Telegram has no red text, so a warning reads as bold with a marker.
function failureNotice(error: unknown) {
  const message = error instanceof Error ? error.message : '';

  if (error instanceof QuotaExhaustedError || /quota|rate limit|429/i.test(message))
    return '⚠️ <b>Assistant is rate limited</b>\nEvery model key is cooling down. Try again in a minute.';

  if (/timed out|abort/i.test(message))
    return '⚠️ <b>That took too long</b>\nThe model did not answer in time. Try again, or ask something narrower.';

  return '⚠️ <b>Something went wrong</b>\nI could not answer that. Try again.';
}

const TELEGRAM_CAPTION_LIMIT = 1024;

// Audio and text arrive as one message so there is no gap between reading and hearing. A reply
// too long to caption is sent as text first, since the words matter more than the audio.
async function speakReply(chatId: string, reply: string) {
  const captionable = reply.length <= TELEGRAM_CAPTION_LIMIT;
  if (!captionable) await sendTelegramReply(chatId, reply);

  try {
    await sendChatAction(chatId, 'upload_voice');
    const audio = await ttsProvider.speak(reply);
    await sendTelegramVoice(chatId, audio, captionable ? reply : undefined);
  } catch (error) {
    logger.error('Voice reply failed', error);
    // The guest still needs the answer, so fall back to text when nothing was sent yet.
    if (captionable) await sendTelegramReply(chatId, reply);
  }
}
