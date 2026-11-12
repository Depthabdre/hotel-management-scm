import { logger } from '../utils/logger';
import { reservationService } from '../services/reservation.service';

// Marks un-arrived bookings past the grace cutoff. Errors are swallowed so a bad run
// never crashes the scheduler.
export async function handleNoShowReservations() {
  try {
    const { noShow, cancelled } = await reservationService.runNoShowSweep();
    if (noShow || cancelled)
      logger.info(`No-show sweep: ${noShow} marked no-show, ${cancelled} holds cancelled`);
  } catch (error) {
    logger.error('No-show sweep failed', error);
  }
}
