import express from 'express';
import rateLimit from 'express-rate-limit';
import request from 'supertest';
import { rateLimitHandler } from '../../src/middleware/rate-limit';

const miniApp = express();
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 2,
  standardHeaders: false,
  legacyHeaders: false,
  handler: rateLimitHandler,
});
miniApp.get('/x', limiter, (_req, res) => {
  res.json({ ok: true });
});

describe('rate limiter', () => {
  it('returns 429 RATE_LIMITED once the limit is exceeded', async () => {
    await request(miniApp).get('/x');
    await request(miniApp).get('/x');
    const res = await request(miniApp).get('/x');
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('RATE_LIMITED');
  });
});
