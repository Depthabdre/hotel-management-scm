import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function originOf(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

export const env = {
  BASE_URL: required('BASE_URL'),
  SMTP_HOST: required('SMTP_HOST'),
  SMTP_USER: required('SMTP_USER'),
  SMTP_PASS: required('SMTP_PASS'),
  FRONTEND_URL: required('FRONTEND_URL'),
  DATABASE_URL: required('DATABASE_URL'),
  JWT_ACCESS_TTL: required('JWT_ACCESS_TTL'),
  JWT_REFRESH_TTL: required('JWT_REFRESH_TTL'),
  PORT: parseInt(process.env.PORT ?? '4000', 10),
  JWT_ACCESS_SECRET: required('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET'),
  SMTP_PORT: parseInt(process.env.SMTP_PORT ?? '2525', 10),
  MAIL_FROM: process.env.MAIL_FROM ?? 'HMS <no-reply@hms.local>',
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10),
  CLOUDINARY_CLOUD_NAME: required('CLOUDINARY_CLOUD_NAME'),
  CLOUDINARY_API_SECRET: required('CLOUDINARY_API_SECRET'),
  CLOUDINARY_API_KEY: required('CLOUDINARY_API_KEY'),
  // Optional. Telegram is skipped when either is unset, so nobody is blocked without a bot.
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ?? '',
  // The Mini App runs under the guest bot, so its initData is signed with this token.
  TELEGRAM_GUEST_BOT_TOKEN: process.env.TELEGRAM_GUEST_BOT_TOKEN ?? '',
  TELEGRAM_GUEST_BOT_PROVIDER_TOKEN: process.env.TELEGRAM_GUEST_BOT_PROVIDER_TOKEN ?? '',
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID ?? '',
  // Forum topic ids. Unset areas fall back to the group's general topic.
  TELEGRAM_TOPIC_HOUSEKEEPING: process.env.TELEGRAM_TOPIC_HOUSEKEEPING ?? '',
  TELEGRAM_TOPIC_FRONT_DESK: process.env.TELEGRAM_TOPIC_FRONT_DESK ?? '',
  TELEGRAM_TOPIC_BILLING: process.env.TELEGRAM_TOPIC_BILLING ?? '',
  TELEGRAM_TOPIC_ADMIN: process.env.TELEGRAM_TOPIC_ADMIN ?? '',
  // Assistant. Every key list is comma separated so keys rotate when one is rate limited.
  GEMINI_API_KEYS: process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  GROQ_API_KEYS:
    process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || process.env.GROK_API_KEY || '',
  GROQ_MODEL: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  GROQ_STT_MODEL: process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo',
  GEMINI_STT_MODEL: process.env.GEMINI_STT_MODEL || 'gemini-3.5-flash',
  // Whisper garbles Amharic, so anything outside this list is re-transcribed by Gemini.
  STT_TRUSTED_LANGUAGES: process.env.STT_TRUSTED_LANGUAGES || 'en',
  LLM_PROVIDERS: process.env.LLM_PROVIDERS || 'gemini,groq',
  TTS_VOICE_EN: process.env.TTS_VOICE_EN || 'en-US-AvaMultilingualNeural',
  TTS_VOICE_AM: process.env.TTS_VOICE_AM || 'am-ET-MekdesNeural',
  TELEGRAM_POLLING: (process.env.TELEGRAM_POLLING ?? 'true') !== 'false',
  // Online booking. An unset CHAPA_SECRET_KEY puts payments in stub mode for local work.
  // The origin only. BASE_URL carries the /api/v1 path, which must not leak into app links.
  PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL || originOf(process.env.BASE_URL)).replace(
    /\/+$/,
    '',
  ),
  CHAPA_SECRET_KEY: process.env.CHAPA_SECRET_KEY ?? '',
  CHAPA_WEBHOOK_SECRET: process.env.CHAPA_WEBHOOK_SECRET ?? '',
  BOOKING_HOLD_MINUTES: parseInt(process.env.BOOKING_HOLD_MINUTES || '30', 10),
};
