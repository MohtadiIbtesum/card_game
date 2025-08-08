// This file contains the logic for the AI/bot players.

const VALUES = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

// --- Bot Bidding Logic (More Conservative) ---
export const makeBotBid = (botPlayer, gameState) => {
    const { highestBid } = gameState;
    const hand = botPlayer.hand.slice(0, 4);
    
    let strength = 0;
    strength += hand.reduce((sum, card) => sum + card.points, 0);
    if (hand.some(c => c.value === 'J')) strength += 1.5;
    if (hand.some(c => c.value === '9')) strength += 1;

    for (const suit of ['♠', '♥', '♣', '♦']) {
        const hasKing = hand.some(c => c.suit === suit && c.value === 'K');
        const hasQueen = hand.some(c => c.suit === suit && c.value === 'Q');
        if (hasKing && hasQueen) {
            strength += 4;
            break;
        }
    }

    let bidDecision = 'pass';
    // The bot is now more conservative and will only bid if its hand strength justifies it.
    const confidenceThreshold = 18;
    if (strength > 4 && highestBid.bid < (16 + Math.floor(strength))) {
        if (highestBid.bid < confidenceThreshold) {
            bidDecision = highestBid.bid + 1;
        } else if (strength > 6) { // Only bid higher than 18 with a strong hand
            bidDecision = highestBid.bid + 1;
        }
    }
    
    // The bot will not bid higher than 22 unless it has a very strong hand
    if (bidDecision > 22 && strength < 8) {
        bidDecision = 'pass';
    }

    console.log(`${botPlayer.name} (Strength: ${strength.toFixed(1)}) bids: ${bidDecision}`);
    return bidDecision;
};


// --- Bot Trump Selection Logic ---
export const chooseBotTrump = (botPlayer) => {
    const hand = botPlayer.hand.slice(0, 4);
    const suitCounts = {};
    const suitStrengths = {};

    for (const card of hand) {
        suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
        suitStrengths[card.suit] = (suitStrengths[card.suit] || 0) + (8 - VALUES.indexOf(card.value));
    }

    let bestSuit = '♠';
    let maxCount = 0;
    let maxStrength = 0;

    for (const suit of ['♠', '♥', '♣', '♦']) {
        const count = suitCounts[suit] || 0;
        const strength = suitStrengths[suit] || 0;
        if (count > maxCount) {
            maxCount = count;
            maxStrength = strength;
            bestSuit = suit;
        } else if (count === maxCount && strength > maxStrength) {
            maxStrength = strength;
            bestSuit = suit;
        }
    }

    console.log(`${botPlayer.name} chooses trump: ${bestSuit}`);
    return bestSuit;
};


// --- Bot Card Playing Logic (with Trump Reveal) ---
export const playBotCard = (botPlayer, gameState) => {
    const { currentTrick, trumpSuit, trumpRevealed } = gameState;
    const hand = botPlayer.hand;
    const leadSuit = currentTrick.length > 0 ? currentTrick[0].card.suit : null;

    // 1. If it's the bot's turn and it can't follow suit, decide whether to reveal trump
    if (leadSuit && !hand.some(c => c.suit === leadSuit) && !trumpRevealed) {
        const highValueTrump = hand.find(c => c.suit === trumpSuit && (c.value === 'J' || c.value === '9'));
        if (highValueTrump) {
            // If the bot has a good trump card, it will decide to reveal the trump
            console.log(`${botPlayer.name} decides to reveal trump.`);
            return 'reveal_trump';
        }
    }

    // 2. If leading the trick, play the highest card of a non-trump suit
    if (!leadSuit) {
        const nonTrumpCards = hand.filter(c => c.suit !== trumpSuit).sort((a, b) => VALUES.indexOf(a.value) - VALUES.indexOf(b.value));
        if (nonTrumpCards.length > 0) {
            return nonTrumpCards[0];
        } else {
            return hand.sort((a, b) => VALUES.indexOf(a.value) - VALUES.indexOf(b.value))[0];
        }
    }

    // 3. If following suit
    const followSuitCards = hand.filter(c => c.suit === leadSuit);
    if (followSuitCards.length > 0) {
        const winningCardInTrick = currentTrick.filter(p => p.card.suit === leadSuit).sort((a, b) => VALUES.indexOf(a.card.value) - VALUES.indexOf(b.card.value))[0]?.card;
        const myWinningCards = followSuitCards.filter(c => VALUES.indexOf(c.value) < VALUES.indexOf(winningCardInTrick.value));

        if (myWinningCards.length > 0) {
            return myWinningCards.sort((a, b) => VALUES.indexOf(b.value) - VALUES.indexOf(a.value))[0];
        } else {
            return followSuitCards.sort((a, b) => VALUES.indexOf(b.value) - VALUES.indexOf(a.value))[0];
        }
    }

    // 4. If cannot follow suit, decide whether to play trump
    const trumpCards = hand.filter(c => c.suit === trumpSuit);
    if (trumpCards.length > 0 && trumpRevealed) {
        return trumpCards.sort((a, b) => VALUES.indexOf(a.value) - VALUES.indexOf(b.value))[0];
    }
    
    // 5. If no other option, "throw away" the lowest-value card
    return hand.sort((a, b) => VALUES.indexOf(b.value) - VALUES.indexOf(a.value))[0];
};
