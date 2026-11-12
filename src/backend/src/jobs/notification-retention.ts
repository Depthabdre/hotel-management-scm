import { logger } from '../utils/logger';
import { notificationService } from '../services/notification.service';

// Prunes stale notifications. Errors are swallowed so a bad run never crashes the scheduler.
export async function pruneOldNotifications() {
  try {
    const { removed } = await notificationService.pruneOld();
    if (removed) logger.info(`Notification sweep: ${removed} removed`);
  } catch (error) {
    logger.error('Notification sweep failed', error);
  }
}
