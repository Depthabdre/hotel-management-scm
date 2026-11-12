import path from 'path';
import express from 'express';
import cors from 'cors';
import { openapiSpec } from './docs/openapi';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import roomRoutes from './routes/room.routes';
import roomTypeRoutes from './routes/room-type.routes';
import uploadRoutes from './routes/upload.routes';
import { notFound } from './middleware/not-found';
import { errorHandler } from './middleware/error-handler';
import seasonalPriceRoutes from './routes/seasonal-price.routes';
import ReservationRoutes from './routes/reservation.routes';
import HouseKeepingRoutes from './routes/housekeeping.routes';
import InvoiceRoutes from './routes/invoice.routes';
import GuestRoutes from './routes/guest.routes';
import auditRoutes from './routes/audit.routes';
import dashboardRoutes from './routes/dashboard.routes';
import systemLogRoutes from './routes/system-log.routes';
import reportRoutes from './routes/report.routes';
import notificationRoutes from './routes/notification.routes';
import publicRoutes from './routes/public.routes';
import { docsHandler } from './docs/scalar';

const app = express();

app.set('trust proxy', 1);
app.use(cors());
// The Chapa signature is computed over the exact bytes, so keep a copy before parsing.
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

// The Mini App is served from the backend origin, which removes CORS and keeps it to one deploy.
app.use('/app', express.static(path.join(__dirname, '..', 'webapp')));

// -- Routes --
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/rooms', roomRoutes);
app.use('/api/v1/room-types', roomTypeRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/settings/seasonal-prices', seasonalPriceRoutes);
app.use('/api/v1/guests', GuestRoutes);
app.use('/api/v1/reservations', ReservationRoutes);
app.use('/api/v1/housekeeping', HouseKeepingRoutes);
app.use('/api/v1/invoices', InvoiceRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/system-logs', systemLogRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/public', publicRoutes);

// -- OpenAPI Docs --
app.get('/api/v1/docs/openapi.json', (req, res) => {
  res.json(openapiSpec);
});

app.use('/api/v1/docs', docsHandler);

// -- Middlewares --
app.use(notFound);
app.use(errorHandler);

export default app;
