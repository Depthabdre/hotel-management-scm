import cron from 'node-cron';
import { logger } from './logger';
import { handleNoShowReservations } from '../jobs/no-show';
import { pruneOldNotifications } from '../jobs/notification-retention';
import { expireUnpaidBookings } from '../jobs/expire-bookings';

export function startCronJobs() {
  // Sweep un-arrived bookings four times a day
  cron.schedule('0 0,6,12,18 * * *', () => {
    logger.info('Running no-show sweep');
    void handleNoShowReservations();
  });

  // Release rooms held by an unpaid online booking
  cron.schedule('*/5 * * * *', () => {
    void expireUnpaidBookings();
  });

  // Prune stale notifications nightly
  cron.schedule('0 3 * * *', () => {
    logger.info('Running notification retention sweep');
    void pruneOldNotifications();
  });
}
