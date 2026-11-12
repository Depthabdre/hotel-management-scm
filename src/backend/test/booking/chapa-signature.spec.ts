import crypto from 'crypto';

const SECRET = 'webhook-secret-for-tests';

// The provider reads the secret at import time, so set it before requiring the module.
process.env.CHAPA_WEBHOOK_SECRET = SECRET;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chapaProvider } = require('../../src/providers/chapa.provider');

const sign = (body: string, secret = SECRET) =>
  crypto.createHmac('sha256', secret).update(body).digest('hex');

describe('chapa webhook signature', () => {
  const body = JSON.stringify({ tx_ref: 'HMS-1-abcd', status: 'success' });

  it('accepts a correctly signed body', () => {
    expect(chapaProvider.verifySignature(body, sign(body))).toBe(true);
  });

  it('rejects a missing signature', () => {
    expect(chapaProvider.verifySignature(body, undefined)).toBe(false);
  });

  it('rejects a signature made with the wrong secret', () => {
    expect(chapaProvider.verifySignature(body, sign(body, 'not-the-secret'))).toBe(false);
  });

  it('rejects a body altered after signing', () => {
    const signature = sign(body);
    const tampered = JSON.stringify({ tx_ref: 'HMS-999-abcd', status: 'success' });
    expect(chapaProvider.verifySignature(tampered, signature)).toBe(false);
  });

  it('rejects a signature of the wrong length', () => {
    expect(chapaProvider.verifySignature(body, 'short')).toBe(false);
  });
});
