export function createItemUseCases(itemRepository) {
  return {
    listPublic: (filters) => itemRepository.listPublic(filters),
    getPublic: (itemId) => itemRepository.getPublic(itemId),
    listOwned: (ownerId) => itemRepository.listOwned(ownerId),
    create: (ownerId, input) => itemRepository.create(ownerId, input),
    update: (ownerId, itemId, changes) => itemRepository.updateOwned(ownerId, itemId, changes),
    close: (ownerId, itemId) => itemRepository.closeOwned(ownerId, itemId),
  };
}
