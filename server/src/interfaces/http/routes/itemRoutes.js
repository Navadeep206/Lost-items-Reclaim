import { Router } from 'express';
import { requireAuth } from '../../../auth.js';
import { parseQuery, itemSchema, itemUpdateSchema } from '../../../validation.js';
import { createItemController } from '../controllers/itemController.js';

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function createItemRouter(itemUseCases) {
  const router = Router();
  const controller = createItemController(itemUseCases);

  router.get(
    '/',
    asyncRoute(async (req, res) => {
      req.filters = parseQuery(req.query);
      return controller.list(req, res);
    }),
  );
  router.get('/mine', requireAuth, asyncRoute(controller.listMine));
  router.get('/:id', asyncRoute(controller.get));
  router.post(
    '/',
    requireAuth,
    asyncRoute(async (req, res) => {
      req.validatedBody = itemSchema.parse(req.body);
      return controller.create(req, res);
    }),
  );
  router.patch(
    '/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      req.validatedBody = itemUpdateSchema.parse(req.body);
      return controller.update(req, res);
    }),
  );
  router.patch('/:id/close', requireAuth, asyncRoute(controller.close));
  router.delete('/:id', requireAuth, asyncRoute(controller.remove));

  return router;
}
