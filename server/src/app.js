import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { User, Item } from './models.js';
import { clearAuthCookie, requireAuth, setAuthCookie } from './auth.js';
import { createItemUseCases } from './application/items/itemUseCases.js';
import { createMongooseItemRepository } from './infrastructure/repositories/mongooseItemRepository.js';
import { createItemRouter } from './interfaces/http/routes/itemRoutes.js';
import { createClaimUseCases } from './application/claims/claimUseCases.js';
import { createMongooseClaimRepository } from './infrastructure/repositories/mongooseClaimRepository.js';
import { createClaimRouter } from './interfaces/http/routes/claimRoutes.js';
import { loginSchema, registerSchema } from './validation.js';

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function cleanUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 180,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  );

  const healthHandler = (_req, res) => {
    res.json({ ok: true, database: Item.db.readyState === 1 ? 'connected' : 'disconnected' });
  };
  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.post(
    '/api/auth/register',
    asyncRoute(async (req, res) => {
      const input = registerSchema.parse(req.body);
      const email = input.email.toLowerCase();
      const existing = await User.findOne({ email });
      if (existing)
        return res.status(409).json({ error: 'An account with this email already exists.' });
      const passwordHash = await bcrypt.hash(input.password, 12);
      try {
        const user = await User.create({ name: input.name, email, passwordHash });
        setAuthCookie(res, String(user._id));
        return res.status(201).json({ user: cleanUser(user) });
      } catch (error) {
        if (error?.code === 11000)
          return res.status(409).json({ error: 'An account with this email already exists.' });
        throw error;
      }
    }),
  );

  app.post(
    '/api/auth/login',
    asyncRoute(async (req, res) => {
      const input = loginSchema.parse(req.body);
      const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
      if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
        return res.status(401).json({ error: 'Email or password is incorrect.' });
      }
      setAuthCookie(res, String(user._id));
      return res.json({ user: cleanUser(user) });
    }),
  );

  app.get(
    '/api/auth/me',
    requireAuth,
    asyncRoute(async (req, res) => {
      const user = await User.findById(req.userId);
      if (!user) {
        clearAuthCookie(res);
        return res
          .status(401)
          .json({ error: 'Your account is no longer available. Sign in again.' });
      }
      return res.json({ user: cleanUser(user) });
    }),
  );

  app.post('/api/auth/logout', (_req, res) => {
    clearAuthCookie(res);
    return res.status(204).end();
  });

  const itemUseCases = createItemUseCases(createMongooseItemRepository());
  app.use('/api/items', createItemRouter(itemUseCases));
  const claimUseCases = createClaimUseCases(createMongooseClaimRepository());
  app.use('/api', createClaimRouter(claimUseCases));

  app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}.` }));
  app.use((error, _req, res, _next) => {
    if (error?.name === 'ZodError') {
      return res.status(400).json({
        error: 'Please check the submitted fields.',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    if (error?.name === 'CastError') return res.status(400).json({ error: 'Invalid record id.' });
    if (error?.name === 'ValidationError')
      return res.status(400).json({ error: 'The submitted record is invalid.' });
    console.error(error);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
