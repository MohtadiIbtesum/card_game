export const MIN_BID = 16;
export const MAX_BID = 28;

export function createInitialBiddingState(playerIds) {
  return {
    bids: playerIds.map(id => ({ playerId: id, bid: null })),
    currentBidderIndex: 0,
    highestBid: MIN_BID - 1,
    highestBidder: null,
    biddingOver: false,
    trumpSuit: null,
  };
}

export function makeBid(state, playerId, bidAmount) {
  if (state.biddingOver || bidAmount <= state.highestBid || bidAmount > MAX_BID) {
    return state;
  }

  const updatedBids = state.bids.map(entry =>
    entry.playerId === playerId ? { ...entry, bid: bidAmount } : entry
  );

  return {
    ...state,
    bids: updatedBids,
    highestBid: bidAmount,
    highestBidder: playerId,
    currentBidderIndex: (state.currentBidderIndex + 1) % state.bids.length,
  };
}

export function passBid(state, playerId) {
  const updatedBids = state.bids.map(entry =>
    entry.playerId === playerId ? { ...entry, bid: 'pass' } : entry
  );

  const activeBidders = updatedBids.filter(entry => entry.bid !== 'pass');
  const biddingOver = activeBidders.length === 1;

  return {
    ...state,
    bids: updatedBids,
    biddingOver,
    currentBidderIndex: (state.currentBidderIndex + 1) % updatedBids.length,
    highestBidder: biddingOver ? activeBidders[0].playerId : state.highestBidder,
  };
}

export function selectTrump(state, suit) {
  if (!state.biddingOver || state.trumpSuit) return state;
  return { ...state, trumpSuit: suit };
}
