import { Claim, Item } from '../../models.js';

function publicClaim(claim) {
  const result = claim.toObject ? claim.toObject() : claim;
  return {
    _id: String(result._id),
    status: result.status,
    responseDetails: result.responseDetails,
    createdAt: result.createdAt,
    item: result.item
      ? {
          _id: String(result.item._id),
          type: result.item.type,
          title: result.item.title,
          category: result.item.category,
          location: result.item.location,
          status: result.item.status,
          ...(result.item.owner
            ? {
                owner: {
                  _id: String(result.item.owner._id || result.item.owner),
                  ...(result.item.owner.name ? { name: result.item.owner.name } : {}),
                },
              }
            : {}),
          ...(result.item.verificationDetails
            ? { verificationDetails: result.item.verificationDetails }
            : {}),
        }
      : null,
    ...(result.claimant
      ? {
          claimant: {
            _id: String(result.claimant._id || result.claimant),
            ...(result.claimant.name ? { name: result.claimant.name } : {}),
          },
        }
      : {}),
  };
}

export function createMongooseClaimRepository() {
  return {
    async createForItem(itemId, claimantId, responseDetails) {
      const item = await Item.findOne({ _id: itemId, status: 'open' }).select('owner').lean();
      if (!item) return { kind: 'item_unavailable' };
      if (String(item.owner) === claimantId) return { kind: 'own_item' };

      try {
        const claim = await Claim.create({ item: item._id, claimant: claimantId, responseDetails });
        return { kind: 'created', claim };
      } catch (error) {
        if (error?.code === 11000) return { kind: 'duplicate' };
        throw error;
      }
    },

    async listSent(claimantId) {
      const claims = await Claim.find({ claimant: claimantId })
        .select('+responseDetails')
        .populate({
          path: 'item',
          select: 'type title category location status owner',
          populate: { path: 'owner', select: 'name' },
        })
        .sort({ createdAt: -1, _id: -1 })
        .lean();
      return claims.map(publicClaim);
    },

    async listReceived(ownerId) {
      const ownedItems = await Item.find({ owner: ownerId }).select('_id');
      const claims = await Claim.find({ item: { $in: ownedItems.map((item) => item._id) } })
        .select('+responseDetails')
        .populate({ path: 'claimant', select: 'name' })
        .populate({
          path: 'item',
          select: '+verificationDetails type title category location status',
        })
        .sort({ createdAt: -1, _id: -1 })
        .lean();
      return claims.map(publicClaim);
    },

    async decide(ownerId, claimId, nextStatus) {
      const claim = await Claim.findById(claimId).populate('item').lean();
      if (!claim) return { kind: 'not_found' };
      if (!claim.item || String(claim.item.owner) !== ownerId) return { kind: 'forbidden' };
      if (!['pending', 'meetup'].includes(claim.status)) return { kind: 'already_decided' };
      if (nextStatus === 'meetup' && claim.status !== 'pending') {
        return { kind: 'invalid_transition' };
      }

      if (nextStatus === 'approved') {
        const itemUpdate = await Item.updateOne(
          { _id: claim.item._id, owner: ownerId, status: 'open' },
          { $set: { status: 'returned' } },
        );
        if (!itemUpdate.modifiedCount) return { kind: 'item_unavailable' };
      }

      const updatedClaim = await Claim.findOneAndUpdate(
        { _id: claim._id, status: { $in: ['pending', 'meetup'] } },
        { $set: { status: nextStatus } },
        { returnDocument: 'after', runValidators: true },
      );
      if (!updatedClaim) return { kind: 'already_decided' };

      if (nextStatus === 'approved') {
        await Claim.updateMany(
          {
            item: claim.item._id,
            _id: { $ne: updatedClaim._id },
            status: { $in: ['pending', 'meetup'] },
          },
          { $set: { status: 'declined' } },
        );
      }
      return { kind: 'updated', claim: updatedClaim };
    },
  };
}
