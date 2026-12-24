import { Router } from 'express';
import { requireAuth } from '../../../auth.js';
import { claimDecisionSchema, claimSchema } from '../../../validation.js';
import { createClaimController } from '../controllers/claimController.js';

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function createClaimRouter(claimUseCases) {
  const router = Router();
  const controller = createClaimController(claimUseCases);

  router.post(
    '/items/:itemId/claims',
    requireAuth,
    asyncRoute(async (req, res) => {
      req.validatedBody = claimSchema.parse(req.body);
      return controller.submit(req, res);
    }),
  );
  router.get('/claims/sent', requireAuth, asyncRoute(controller.listSent));
  router.get('/claims/received', requireAuth, asyncRoute(controller.listReceived));
  router.patch(
    '/claims/:id',
    requireAuth,
    asyncRoute(async (req, res) => {
      req.validatedBody = claimDecisionSchema.parse(req.body);
      return controller.decide(req, res);
    }),
  );

  return router;
}
