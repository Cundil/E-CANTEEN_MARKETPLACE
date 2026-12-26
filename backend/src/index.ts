import 'dotenv/config';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { publicRouter } from './routes/public';
import { authRouter } from './routes/auth';
import { vendorRouter } from './routes/vendor';
import { webhooksRouter } from './routes/webhooks';
import { errorHandler } from './middleware/error';
import { startExpiryWatcher } from './lib/expiry';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: [FRONTEND_URL, 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Serve uploaded menu & static QRIS images safely
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Rate limiting on sensitive public mutation routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT', message: 'Terlalu banyak permintaan. Coba lagi beberapa saat.' },
  },
});

const orderLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT', message: 'Terlalu banyak percobaan pemesanan. Tunggu sebentar.' },
  },
});

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'QuickByte E-Canteen API',
      status: 'ok',
      midtransMode: process.env.MIDTRANS_SERVER_KEY ? 'sandbox_live' : 'sandbox_simulator',
      timestamp: new Date().toISOString(),
    },
  });
});

app.post('/api/v1/orders', orderLimiter);
app.get('/api/v1/orders/:order_code/status', rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT',
        message: 'Pemeriksaan status pembayaran dijeda sementara.',
        retry_after_seconds: Number(res.getHeader('Retry-After')) || 10,
      },
    });
  },
}));
app.use('/api/v1/auth', authLimiter, authRouter);
app.use('/api/v1/webhooks', webhooksRouter);
app.use('/api/v1/vendor', vendorRouter);
app.use('/api/v1', publicRouter);

app.use(errorHandler);

startExpiryWatcher();

app.listen(PORT, () => {
  console.log(`QuickByte E-Canteen Backend running at http://localhost:${PORT}/api/v1`);
});
