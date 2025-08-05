// export const SUITS = ['S', 'H', 'D', 'C'];
// export const VALUES = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// export function shuffleDeck(array) {
//   const arr = [...array];
//   for (let i = arr.length - 1; i > 0; i--) {
//     const j = Math.floor(Math.random() * (i + 1));
//     [arr[i], arr[j]] = [arr[j], arr[i]];
//   }
//   return arr;
// }

// export function generateDeck() {
//   const deck = [];
//   for (const suit of SUITS) {
//     for (const value of VALUES) {
//       deck.push(`${suit}${value}`);
//     }
//   }
//   return shuffleDeck(deck);
// }

// export function dealCards(deck, playerIds) {
//   if (!Array.isArray(playerIds) || playerIds.length === 0) {
//     throw new Error('No players to deal cards to');
//   }
//   const hands = {};
//   playerIds.forEach((id) => {
//     hands[id] = [];
//   });
//   deck.forEach((card, index) => {
//     const player = playerIds[index % playerIds.length];
//     hands[player].push(card);
//   });
//   return hands;
// }
