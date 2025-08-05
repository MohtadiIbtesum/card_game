const CARD_ORDER = ['7', '8', 'Q', 'K', '10', 'A', '9', 'J'];

export function getCardValue(card) {
  return card.slice(1);
}

export function getCardSuit(card) {
  return card[0];
}

export function compareCards(cardA, cardB, leadSuit, trumpSuit) {
  const suitA = getCardSuit(cardA);
  const suitB = getCardSuit(cardB);
  const valA = getCardValue(cardA);
  const valB = getCardValue(cardB);

  if (suitA === suitB) {
    return CARD_ORDER.indexOf(valA) > CARD_ORDER.indexOf(valB) ? cardA : cardB;
  }

  if (suitA === trumpSuit) return cardA;
  if (suitB === trumpSuit) return cardB;
  if (suitA === leadSuit) return cardA;
  if (suitB === leadSuit) return cardB;

  return cardA; // Default fallback
}

export function determineTrickWinner(playedCards, trumpSuit) {
  if (playedCards.length === 0) return null;

  const leadSuit = getCardSuit(playedCards[0].card);
  let winningCard = playedCards[0];

  for (let i = 1; i < playedCards.length; i++) {
    const currentCard = playedCards[i];
    const betterCard = compareCards(winningCard.card, currentCard.card, leadSuit, trumpSuit);
    if (betterCard === currentCard.card) {
      winningCard = currentCard;
    }
  }

  return winningCard.playerId;
}
