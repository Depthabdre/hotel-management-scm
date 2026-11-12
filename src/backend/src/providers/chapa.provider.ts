import crypto from 'crypto';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const BASE = 'https://api.chapa.co/v1';

export const chapaEnabled = Boolean(env.CHAPA_SECRET_KEY);

if (!chapaEnabled) {
  logger.warn('Chapa disabled: set CHAPA_SECRET_KEY to take real payments. Using stub links.');
}

export interface ChapaCheckout {
  txRef: string;
  checkoutUrl: string;
  stub: boolean;
}

interface InitInput {
  txRef: string;
  amount: string;
  email?: string | null;
  firstName: string;
  lastName: string;
  phone?: string | null;
}

export const chapaProvider = {
  enabled: () => chapaEnabled,

  async initialize(input: InitInput): Promise<ChapaCheckout> {
    // Without a key the flow still works end to end, it just cannot collect money.
    if (!chapaEnabled)
      return {
        txRef: input.txRef,
        checkoutUrl: `${env.PUBLIC_BASE_URL}/app/paid.html?tx_ref=${input.txRef}&stub=1`,
        stub: true,
      };

    const response = await fetch(`${BASE}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CHAPA_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: 'ETB',
        email: input.email || undefined,
        first_name: input.firstName,
        last_name: input.lastName,
        phone_number: input.phone || undefined,
        tx_ref: input.txRef,
        callback_url: `${env.PUBLIC_BASE_URL}/api/v1/public/payments/chapa/webhook`,
        return_url: `${env.PUBLIC_BASE_URL}/app/paid.html?tx_ref=${input.txRef}`,
        'customization[title]': 'Hill Side Hotel',
        'customization[description]': 'Room booking',
      }),
    });

    const body = (await response.json()) as {
      status?: string;
      message?: string;
      data?: { checkout_url?: string };
    };

    if (!response.ok || !body.data?.checkout_url)
      throw new Error(`Chapa initialize failed: ${body.message ?? response.status}`);

    return { txRef: input.txRef, checkoutUrl: body.data.checkout_url, stub: false };
  },

  // Chapa is the source of truth for whether money actually moved.
  async verify(txRef: string): Promise<{ paid: boolean; amount?: string }> {
    if (!chapaEnabled) return { paid: true };

    const response = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(txRef)}`, {
      headers: { Authorization: `Bearer ${env.CHAPA_SECRET_KEY}` },
    });

    const body = (await response.json()) as {
      status?: string;
      data?: { status?: string; amount?: number | string };
    };

    const paid = body.status === 'success' && body.data?.status === 'success';
    return { paid, amount: body.data?.amount != null ? String(body.data.amount) : undefined };
  },

  verifySignature(rawBody: string, signature?: string) {
    if (!env.CHAPA_WEBHOOK_SECRET) return true;
    if (!signature) return false;

    const expected = crypto
      .createHmac('sha256', env.CHAPA_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  },
};
