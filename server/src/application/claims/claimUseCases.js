export function createClaimUseCases(claimRepository) {
  return {
    submit: (itemId, claimantId, responseDetails) =>
      claimRepository.createForItem(itemId, claimantId, responseDetails),
    listSent: (claimantId) => claimRepository.listSent(claimantId),
    listReceived: (ownerId) => claimRepository.listReceived(ownerId),
    decide: (ownerId, claimId, status) => claimRepository.decide(ownerId, claimId, status),
  };
}
