import { Item } from '../../models.js';

function publicItem(item) {
  return {
    id: String(item._id),
    type: item.type,
    title: item.title,
    category: item.category,
    description: item.description,
    location: item.location,
    occurredAt: item.occurredAt,
    status: item.status,
    owner: item.owner?._id ? { id: String(item.owner._id), name: item.owner.name } : undefined,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function ownerItem(item) {
  return {
    ...publicItem(item),
    owner: item.owner?._id
      ? { id: String(item.owner._id), name: item.owner.name }
      : { id: String(item.owner) },
    verificationDetails: item.verificationDetails || '',
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPublicQuery(filters) {
  const query = { status: filters.status };
  if (filters.type) query.type = filters.type;
  if (filters.category) query.category = filters.category;
  if (filters.q) query.$text = { $search: filters.q };
  if (filters.location) query.location = { $regex: escapeRegex(filters.location), $options: 'i' };
  if (filters.from || filters.to) {
    query.occurredAt = {};
    if (filters.from) query.occurredAt.$gte = filters.from;
    if (filters.to) query.occurredAt.$lte = filters.to;
  }
  return query;
}

export function createMongooseItemRepository() {
  return {
    async listPublic(filters) {
      const query = buildPublicQuery(filters);
      const [documents, total] = await Promise.all([
        Item.find(query)
          .select('-verificationDetails')
          .populate('owner', 'name')
          .sort({ occurredAt: -1, _id: -1 })
          .skip((filters.page - 1) * filters.limit)
          .limit(filters.limit)
          .lean(),
        Item.countDocuments(query),
      ]);
      return {
        items: documents.map(publicItem),
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      };
    },

    async getPublic(itemId) {
      const item = await Item.findById(itemId)
        .select('-verificationDetails')
        .populate('owner', 'name')
        .lean();
      return item ? publicItem(item) : null;
    },

    async listOwned(ownerId) {
      const items = await Item.find({ owner: ownerId })
        .select('+verificationDetails')
        .sort({ updatedAt: -1 })
        .lean();
      return items.map(ownerItem);
    },

    async create(ownerId, input) {
      const item = await Item.create({ ...input, owner: ownerId });
      return ownerItem(item);
    },

    async updateOwned(ownerId, itemId, changes) {
      const item = await Item.findOneAndUpdate({ _id: itemId, owner: ownerId }, changes, {
        returnDocument: 'after',
        runValidators: true,
        select: '+verificationDetails',
      }).lean();
      return item ? ownerItem(item) : null;
    },

    async closeOwned(ownerId, itemId) {
      const item = await Item.findOne({ _id: itemId, owner: ownerId }).select('status').lean();
      if (!item) return { kind: 'not_found' };
      if (item.status !== 'open') return { kind: 'conflict' };

      const closed = await Item.findOneAndUpdate(
        { _id: itemId, owner: ownerId, status: 'open' },
        { $set: { status: 'closed' } },
        { returnDocument: 'after', runValidators: true, select: '+verificationDetails' },
      ).lean();
      return closed ? { kind: 'closed', item: ownerItem(closed) } : { kind: 'conflict' };
    },
  };
}
