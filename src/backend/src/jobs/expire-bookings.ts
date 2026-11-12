import { logger } from '../utils/logger';
import { bookingService } from '../services/booking.service';

// Errors are swallowed so a bad run never crashes the scheduler
export async function expireUnpaidBookings() {
  try {
    const { expired } = await bookingService.expireUnpaidHolds();
    if (expired) logger.info(`Released ${expired} unpaid online booking holds`);
  } catch (error) {
    logger.error('Booking hold sweep failed', error);
  }
}
