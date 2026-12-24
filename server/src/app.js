import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { User, Item, Claim } from './models.js';
import { clearAuthCookie, requireAuth, setAuthCookie } from './auth.js';
import {
  claimDecisionSchema,
  claimSchema,
  itemSchema,
  itemUpdateSchema,
  loginSchema,
  parseQuery,
  registerSchema,
} from './validation.js';

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function cleanUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

function publicItem(item) {
  const data = item.toObject ? item.toObject() : item;
  return {
    ...data,
    id: String(data._id),
    owner: data.owner?._id ? cleanUser(data.owner) : String(data.owner),
  };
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

  app.get(
    '/api/items',
    asyncRoute(async (req, res) => {
      const filters = parseQuery(req.query);
      const query = { status: filters.status };
      if (filters.type) query.type = filters.type;
      if (filters.category) query.category = filters.category;
      if (filters.q) query.$text = { $search: filters.q };
      const items = await Item.find(query)
        .select('-verificationDetails')
        .populate('owner', 'name')
        .sort({ occurredAt: -1 })
        .limit(filters.limit);
      return res.json({ items: items.map(publicItem) });
    }),
  );

  app.get(
    '/api/items/mine',
    requireAuth,
    asyncRoute(async (req, res) => {
      const items = await Item.find({ owner: req.userId })
        .select('+verificationDetails')
        .sort({ updatedAt: -1 });
      return res.json({ items: items.map(publicItem) });
    }),
  );

  app.post(
    '/api/items',
    requireAuth,
    asyncRoute(async (req, res) => {
      const input = itemSchema.parse(req.body);
      const item = await Item.create({ ...input, owner: req.userId });
      return res.status(201).json({ item: publicItem(item) });
    }),
  );

  app.get(
    '/api/items/:id',
    asyncRoute(async (req, res) => {
      const item = await Item.findById(req.params.id).populate('owner', 'name');
      if (!item) return res.status(404).json({ error: 'Item not found.' });
      return res.json({ item: publicItem(item) });
    }),
  );

  app.patch(
    '/api/items/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const changes = itemUpdateSchema.parse(req.body);
      const item = await Item.findOneAndUpdate({ _id: req.params.id, owner: req.userId }, changes, {
        new: true,
        runValidators: true,
        select: '+verificationDetails',
      });
      if (!item)
        return res.status(404).json({ error: 'Item not found or you do not own this post.' });
      return res.json({ item: publicItem(item) });
    }),
  );

  app.delete(
    '/api/items/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const item = await Item.findOneAndDelete({ _id: req.params.id, owner: req.userId });
      if (!item)
        return res.status(404).json({ error: 'Item not found or you do not own this post.' });
      await Claim.deleteMany({ item: item._id });
      return res.status(204).end();
    }),
  );

  app.post(
    '/api/items/:id/claims',
    requireAuth,
    asyncRoute(async (req, res) => {
      const input = claimSchema.parse(req.body);
      const item = await Item.findOne({ _id: req.params.id, status: 'open' });
      if (!item) return res.status(404).json({ error: 'This post is no longer open.' });
      if (String(item.owner) === req.userId)
        return res.status(403).json({ error: 'You cannot respond to your own post.' });
      try {
        const claim = await Claim.create({
          item: item._id,
          claimant: req.userId,
          responseDetails: input.responseDetails,
        });
        return res
          .status(201)
          .json({ claim: { id: String(claim._id), item: String(item._id), status: claim.status } });
      } catch (error) {
        if (error?.code === 11000)
          return res.status(409).json({ error: 'You already responded to this post.' });
        throw error;
      }
    }),
  );

  app.get(
    '/api/claims/sent',
    requireAuth,
    asyncRoute(async (req, res) => {
      const claims = await Claim.find({ claimant: req.userId })
        .select('+responseDetails')
        .populate({ path: 'item', select: 'type title category location status owner' })
        .sort({ createdAt: -1 });
      return res.json({ claims });
    }),
  );

  app.get(
    '/api/claims/received',
    requireAuth,
    asyncRoute(async (req, res) => {
      const ownedItems = await Item.find({ owner: req.userId }).select('_id');
      const claims = await Claim.find({ item: { $in: ownedItems.map((item) => item._id) } })
        .select('+responseDetails')
        .populate({ path: 'claimant', select: 'name' })
        .populate({
          path: 'item',
          select: '+verificationDetails type title category location status',
        })
        .sort({ createdAt: -1 });
      return res.json({ claims });
    }),
  );

  app.patch(
    '/api/claims/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      const { status } = claimDecisionSchema.parse(req.body);
      const claim = await Claim.findById(req.params.id).populate('item');
      if (!claim) return res.status(404).json({ error: 'Claim not found.' });
      if (String(claim.item.owner) !== req.userId)
        return res.status(403).json({ error: 'Only the post owner can review this response.' });
      if (['approved', 'declined'].includes(claim.status))
        return res.status(409).json({ error: 'This response has already been decided.' });
      claim.status = status;
      await claim.save();
      if (status === 'approved') {
        await Item.updateOne(
          { _id: claim.item._id, owner: req.userId },
          { $set: { status: 'returned' } },
        );
        await Claim.updateMany(
          { item: claim.item._id, _id: { $ne: claim._id }, status: { $in: ['pending', 'meetup'] } },
          { $set: { status: 'declined' } },
        );
      }
      return res.json({ claim: { id: String(claim._id), status: claim.status } });
    }),
  );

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
