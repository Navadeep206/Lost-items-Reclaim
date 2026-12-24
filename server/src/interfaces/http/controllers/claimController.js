export function createClaimController(claimUseCases) {
  return {
    submit: async (req, res) => {
      const result = await claimUseCases.submit(
        req.params.itemId,
        req.userId,
        req.validatedBody.responseDetails,
      );
      if (result.kind === 'item_unavailable') {
        return res.status(404).json({ error: 'This post is no longer open.' });
      }
      if (result.kind === 'own_item') {
        return res.status(403).json({ error: 'You cannot respond to your own post.' });
      }
      if (result.kind === 'duplicate') {
        return res.status(409).json({ error: 'You already responded to this post.' });
      }
      return res.status(201).json({
        claim: {
          id: String(result.claim._id),
          item: String(result.claim.item),
          status: result.claim.status,
        },
      });
    },

    listSent: async (req, res) => res.json({ claims: await claimUseCases.listSent(req.userId) }),

    listReceived: async (req, res) =>
      res.json({ claims: await claimUseCases.listReceived(req.userId) }),

    decide: async (req, res) => {
      const result = await claimUseCases.decide(
        req.userId,
        req.params.id,
        req.validatedBody.status,
      );
      if (result.kind === 'not_found') return res.status(404).json({ error: 'Claim not found.' });
      if (result.kind === 'forbidden') {
        return res.status(403).json({ error: 'Only the post owner can review this response.' });
      }
      if (result.kind === 'already_decided') {
        return res.status(409).json({ error: 'This response has already been decided.' });
      }
      if (result.kind === 'invalid_transition') {
        return res.status(409).json({ error: 'An in-person check has already been requested.' });
      }
      if (result.kind === 'item_unavailable') {
        return res.status(409).json({ error: 'This post is no longer open.' });
      }
      return res.json({ claim: { id: String(result.claim._id), status: result.claim.status } });
    },
  };
}
