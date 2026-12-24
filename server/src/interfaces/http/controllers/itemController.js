export function createItemController(itemUseCases) {
  return {
    list: async (req, res) => res.json(await itemUseCases.listPublic(req.filters)),

    get: async (req, res) => {
      const item = await itemUseCases.getPublic(req.params.id);
      if (!item) return res.status(404).json({ error: 'Item not found.' });
      return res.json({ item });
    },

    listMine: async (req, res) => res.json({ items: await itemUseCases.listOwned(req.userId) }),

    create: async (req, res) => {
      const item = await itemUseCases.create(req.userId, req.validatedBody);
      return res.status(201).json({ item });
    },

    update: async (req, res) => {
      const item = await itemUseCases.update(req.userId, req.params.id, req.validatedBody);
      if (!item)
        return res.status(404).json({ error: 'Item not found or you do not own this post.' });
      return res.json({ item });
    },

    close: async (req, res) => {
      const result = await itemUseCases.close(req.userId, req.params.id);
      if (result.kind === 'not_found') {
        return res.status(404).json({ error: 'Item not found or you do not own this post.' });
      }
      if (result.kind === 'conflict') {
        return res.status(409).json({ error: 'Only an open post can be closed.' });
      }
      return res.json({ item: result.item });
    },

    remove: async (req, res) => {
      const result = await itemUseCases.close(req.userId, req.params.id);
      if (result.kind === 'not_found') {
        return res.status(404).json({ error: 'Item not found or you do not own this post.' });
      }
      if (result.kind === 'conflict') {
        return res.status(409).json({ error: 'Only an open post can be closed.' });
      }
      return res.status(204).end();
    },
  };
}
