import { Request, Response } from 'express';
import { reservationService } from '../services/reservation.service';
import { sendSuccess } from '../utils/send-response';
import { ListReservationsQuery } from '../validators/reservation.validators';
import { serializeReservation } from '../serializers/reservation.serializer';
import { parseId } from '../utils/parse-id';
import { serializeFolio } from '../serializers/folio.serializer';
import { serializeTaskSummary } from '../serializers/housekeeping.serializer';
import { invoiceService } from '../services/invoice.service';
import { serializeInvoice } from '../serializers/invoice.serializer';
import { checkoutService } from '../services/checkout.service';
import { logger } from '../utils/logger';

export const reservationController = {
  async create(req: Request, res: Response) {
    const data = await reservationService.create(req.body, req.user!.id);
    sendSuccess(res, { status: 201, message: 'Reservation created', data });
  },

  async list(_req: Request, res: Response) {
    const { data, meta } = await reservationService.findAll(
      res.locals.query as ListReservationsQuery,
    );
    sendSuccess(res, {
      message: 'Reservations retrieved',
      data: data.map(serializeReservation),
      meta,
    });
  },

  async getById(req: Request, res: Response) {
    const data = await reservationService.findById(parseId(req.params.id));
    sendSuccess(res, { message: 'Reservation retrieved', data: serializeReservation(data) });
  },

  async update(req: Request, res: Response) {
    const data = await reservationService.update(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, { message: 'Reservation updated', data: serializeReservation(data) });
  },

  async extend(req: Request, res: Response) {
    const data = await reservationService.extendStay(
      parseId(req.params.id),
      req.body,
      req.user!.id,
    );
    sendSuccess(res, { message: 'Stay extended', data: serializeReservation(data) });
  },

  async updateStatus(req: Request, res: Response) {
    const data = await reservationService.updateStatus(
      parseId(req.params.id),
      req.body,
      req.user!.id,
    );
    sendSuccess(res, { message: 'Reservation status updated', data: serializeReservation(data) });
  },

  async prepayment(req: Request, res: Response) {
    const data = await reservationService.recordPrepayment(
      parseId(req.params.id),
      req.body,
      req.user!.id,
    );
    sendSuccess(res, { message: 'Prepayment recorded', data: serializeReservation(data) });
  },

  async checkIn(req: Request, res: Response) {
    const data = await reservationService.checkIn(parseId(req.params.id), req.user!.id);
    sendSuccess(res, {
      message: 'Reservation checked in',
      data: serializeReservation(data),
    });
  },

  async reinstate(req: Request, res: Response) {
    const data = await reservationService.reinstate(parseId(req.params.id), req.user!.id);
    sendSuccess(res, { message: 'Reservation reinstated', data: serializeReservation(data) });
  },

  async checkOut(req: Request, res: Response) {
    const { reservation, task } = await reservationService.checkOut(
      parseId(req.params.id),
      req.user!.id,
    );

    if (req.body?.express === true) {
      try {
        const invoice = await invoiceService.generate(
          {
            reservationId: reservation.id,
          },
          req.user!.id,
        );
        void invoiceService
          .sendReceipt(invoice.id)
          .catch((e) => logger.error('Express receipt email failed', e));
      } catch (e) {
        logger.error('Express invoice generation failed', e);
      }
    }

    sendSuccess(res, {
      message: 'Reservation checked out',
      data: {
        ...serializeReservation(reservation),
        housekeepingTask: serializeTaskSummary(task),
      },
    });
  },

  async checkoutSummary(req: Request, res: Response) {
    const data = await checkoutService.summary(parseId(req.params.id));
    sendSuccess(res, { message: 'Checkout summary retrieved', data });
  },

  async finalizeCheckout(req: Request, res: Response) {
    const result = await checkoutService.finalize(parseId(req.params.id), req.body, req.user!.id);
    sendSuccess(res, {
      message: result.settled ? 'Checkout completed successfully' : 'Partial payment recorded',
      data: {
        settled: result.settled,
        remainingBalance: result.remainingBalance,
        ...(result.invoice ? { invoice: serializeInvoice(result.invoice) } : {}),
        ...(result.checkout
          ? {
              reservation: serializeReservation(result.checkout.reservation),
              housekeepingTask: serializeTaskSummary(result.checkout.task),
            }
          : {}),
      },
    });
  },

  async addFolioItems(req: Request, res: Response) {
    const data = await reservationService.addFolioItems(
      parseId(req.params.id),
      req.body,
      req.user!.id,
    );
    sendSuccess(res, { status: 201, message: 'Items added to folio', data: serializeFolio(data) });
  },

  async getFolio(req: Request, res: Response) {
    const data = await reservationService.getFolio(parseId(req.params.id));
    sendSuccess(res, { message: 'Folio retrieved', data: serializeFolio(data) });
  },

  async stats(_req: Request, res: Response) {
    const data = await reservationService.stats();
    sendSuccess(res, { message: 'Reservation stats retrieved', data });
  },
};
