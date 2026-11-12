import crypto from 'crypto';
import { env } from '../config/env';

export interface TelegramWebAppUser {
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
}

const MAX_AGE_SECONDS = 24 * 60 * 60;

// Telegram signs initData with a key derived from the bot token, so a valid signature proves the
// caller really is that Telegram user. Anything unsigned is treated as an anonymous browser.
export function verifyInitData(
  initData: string,
  // The Mini App is launched by the guest bot, so its token signs initData. Falling back to the
  // staff token keeps a single-bot setup working.
  botToken = env.TELEGRAM_GUEST_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN,
): TelegramWebAppUser | null {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const checkString = [...params.entries()]
    .map(([k, v]) => [k, v] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = crypto.createHmac('sha256', secret).update(checkString).digest('hex');

  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const authDate = Number(params.get('auth_date') ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > MAX_AGE_SECONDS) return null;

  try {
    const user = JSON.parse(params.get('user') ?? 'null') as {
      id?: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    } | null;

    if (!user?.id) return null;
    return {
      id: String(user.id),
      firstName: user.first_name ?? 'Guest',
      lastName: user.last_name,
      username: user.username,
    };
  } catch {
    return null;
  }
}
