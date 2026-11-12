import dns from 'dns';
import app from './app';
import http from 'http';

// Node resolves verbatim, so a host with an AAAA record is tried over IPv6 first. WSL2 and many
// networks here have no IPv6 route, which stalls outbound calls until they time out.
dns.setDefaultResultOrder('ipv4first');
import { env } from './config/env';
import { initSockets } from './sockets/socket';
import { startCronJobs } from './utils/cron';
import { startTelegramPolling } from './telegram/poller';
import { startGuestBot } from './telegram/guest-bot';
import { logger } from './utils/logger';

const httpServer = http.createServer(app);
initSockets(httpServer);
startCronJobs();
startTelegramPolling();
startGuestBot();

httpServer.listen(env.PORT, () => {
  logger.info(`Server is running on port ${env.PORT}`);
  logger.info(`Base URL: ${env.BASE_URL}`);
});
