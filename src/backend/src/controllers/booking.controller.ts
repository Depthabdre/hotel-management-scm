import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { sendSuccess } from '../utils/send-response';
import { bookingService } from '../services/booking.service';
import { enqueueGuestUpdate } from '../telegram/guest-bot';
import { telegramPayments } from '../providers/telegram-payments.provider';
import { chapaProvider } from '../providers/chapa.provider';
import { CreateBookingInput, PublicAvailabilityQuery } from '../validators/booking.validators';

export const bookingController = {
  /**
   * Telegram retries anything that is not answered promptly, and a pre-checkout query expires
   * after ten seconds, so acknowledge first and do the work after.
   */
  async guestWebhook(req: Request, res: Response) {
    const secret = req.get('X-Telegram-Bot-Api-Secret-Token');
    if (secret !== telegramPayments.webhookSecret()) {
      res.status(401).json({ status: 'error', message: 'Unauthorized', code: 'UNAUTHORIZED' });
      return;
    }

    res.status(200).json({ ok: true });
    void enqueueGuestUpdate(req.body).catch(() => undefined);
  },

  async availability(_req: Request, res: Response) {
    const data = await bookingService.availability(res.locals.query as PublicAvailabilityQuery);
    sendSuccess(res, { message: 'Availability retrieved', data });
  },

  async create(req: Request, res: Response) {
    const data = await bookingService.create(req.body as CreateBookingInput);
    sendSuccess(res, { status: 201, message: 'Booking created', data });
  },

  async status(req: Request, res: Response) {
    const data = await bookingService.status(String(req.params.reference));
    sendSuccess(res, { message: 'Booking status retrieved', data });
  },

  // The browser calls this on return from Chapa so the guest sees a result even if the
  // webhook is slow or unreachable. It re-verifies with Chapa, so it cannot be spoofed.
  async confirm(req: Request, res: Response) {
    const data = await bookingService.settle(String(req.params.reference));
    sendSuccess(res, { message: 'Booking status refreshed', data });
  },

  async webhook(req: Request, res: Response) {
    const raw = (req as Request & { rawBody?: string }).rawBody ?? '';
    const signature =
      (req.headers['chapa-signature'] as string) || (req.headers['x-chapa-signature'] as string);

    if (!chapaProvider.verifySignature(raw, signature)) {
      logger.warn('Rejected a Chapa webhook with a bad signature');
      return res.status(401).json({ status: 'error', code: 'INVALID_SIGNATURE' });
    }

    const txRef = (req.body as { tx_ref?: string; reference?: string })?.tx_ref;
    if (!txRef) return res.status(400).json({ status: 'error', code: 'MISSING_TX_REF' });

    // Always 200 so Chapa stops retrying. Failures are ours to chase in the logs.
    try {
      await bookingService.settle(txRef);
    } catch (error) {
      logger.error(`Chapa webhook for ${txRef} failed`, error);
    }

    return res.json({ status: 'success' });
  },
};
