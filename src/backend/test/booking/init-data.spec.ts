import crypto from 'crypto';

const TOKEN = 'test-bot-token-for-init-data';

// env reads process.env at import time, so set the token before requiring anything that uses it.
process.env.TELEGRAM_BOT_TOKEN = TOKEN;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { verifyInitData } = require('../../src/utils/telegram-init-data');

const sign = (params: Record<string, string>, token = TOKEN) => {
  const checkString = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = crypto.createHmac('sha256', secret).update(checkString).digest('hex');

  return new URLSearchParams({ ...params, hash }).toString();
};

const user = JSON.stringify({ id: 55501, first_name: 'Abel', username: 'abel_t' });
const now = () => String(Math.floor(Date.now() / 1000));

describe('telegram init data verification', () => {
  it('rejects empty input', () => {
    expect(verifyInitData('')).toBeNull();
  });

  it('rejects data with no hash', () => {
    expect(verifyInitData(`user=${encodeURIComponent(user)}&auth_date=${now()}`)).toBeNull();
  });

  it('accepts a correctly signed payload', () => {
    const result = verifyInitData(sign({ user, auth_date: now() }));
    expect(result).toMatchObject({ id: '55501', firstName: 'Abel', username: 'abel_t' });
  });

  it('rejects a payload signed with the wrong token', () => {
    expect(verifyInitData(sign({ user, auth_date: now() }, 'not-the-bot-token'))).toBeNull();
  });

  it('rejects a payload whose fields were tampered with after signing', () => {
    const signed = sign({ user, auth_date: now() });
    const tampered = signed.replace(
      encodeURIComponent(user),
      encodeURIComponent(JSON.stringify({ id: 999, first_name: 'Impostor' })),
    );
    expect(verifyInitData(tampered)).toBeNull();
  });

  it('rejects a signature that is stale', () => {
    const old = String(Math.floor(Date.now() / 1000) - 60 * 60 * 48);
    expect(verifyInitData(sign({ user, auth_date: old }))).toBeNull();
  });

  it('rejects a payload with no user', () => {
    expect(verifyInitData(sign({ auth_date: now() }))).toBeNull();
  });

  // The Mini App runs under the guest bot, so production verifies with that token.
  it('verifies against an explicitly supplied bot token', () => {
    const guestToken = 'guest-bot-token';
    const signed = sign({ user, auth_date: now() }, guestToken);

    expect(verifyInitData(signed, guestToken)).toMatchObject({ id: '55501' });
    expect(verifyInitData(signed, TOKEN)).toBeNull();
  });
});
