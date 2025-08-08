import React from 'react';
import Card from './Card';

const SUITS = ['♠', '♥', '♣', '♦'];
const VALUES = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

const Player = ({ player, position, isMyHand, isMyTurn, gamePhase, onCardClick, isHost, kickBot }) => {
  const positionClasses = {
    bottom: 'bottom-8 left-1/2 -translate-x-1/2 flex-col',
    top: 'top-8 left-1/2 -translate-x-1/2 flex-col-reverse',
    left: 'left-24 top-1/2 -translate-y-1/2 flex-row items-center gap-4',
    right: 'right-24 top-1/2 -translate-y-1/2 flex-row-reverse items-center gap-4',
  };

  if (!player) return null;

  let cardsToShow = (gamePhase === 'bidding' || gamePhase === 'choose_trump') ? player.hand.slice(0, 4) : player.hand;

  // Sort the cards for the current player's hand
  if (isMyHand && cardsToShow) {
    cardsToShow.sort((a, b) => {
      const suitComparison = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
      if (suitComparison !== 0) {
        return suitComparison;
      }
      return VALUES.indexOf(a.value) - VALUES.indexOf(b.value);
    });
  }

  return (
    <div className={`absolute flex ${positionClasses[position]}`}>
      {/* Player Avatar and Name */}
      <div className={`flex flex-col items-center gap-2 mb-4 md:mb-0 transition-opacity duration-500 ${player.isDummy && !player.isBot ? 'opacity-50' : 'opacity-100'}`}>
        <div className="w-16 h-16 rounded-full bg-gray-700 border-2 border-gray-500 flex items-center justify-center overflow-hidden">
            {player.avatarUrl ? (
                <img src={player.avatarUrl} alt={player.name} className="w-full h-full object-cover" />
            ) : (
                <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"></path></svg>
            )}
        </div>
        <div className="flex items-center gap-2">
            <span className={`font-bold text-white bg-black/30 px-3 py-1 rounded-full ${player.isDummy ? 'italic' : ''}`}>{player.name}</span>
            {isHost && player.isBot && gamePhase !== 'playing' && (
                <button onClick={() => kickBot(player.uid)} className="text-red-500 hover:text-red-400 text-xs font-bold">[Kick]</button>
            )}
        </div>
      </div>

      {/* Player Hand */}
      <div className="relative w-96 h-48 flex justify-center items-center">
        {cardsToShow && cardsToShow.map((card, i) => {
          const totalCards = cardsToShow.length;
          const middleCard = (totalCards - 1) / 2;
          const rotation = (i - middleCard) * 10;
          
          let transform = '';
          if (position === 'bottom' || position === 'top') {
            const xOffset = (i - middleCard) * 35;
            const yOffset = Math.abs(i - middleCard) * 6;
            transform = `translateX(${xOffset}px) translateY(${yOffset}px) rotate(${rotation}deg)`;
            if (position === 'top') transform += ' rotate(180deg)';
          } 
          else {
            const yOffset = (i - middleCard) * 35;
            const xOffset = Math.abs(i - middleCard) * 6;
            transform = `translateY(${yOffset}px) translateX(${xOffset}px) rotate(${rotation}deg)`;
            if (position === 'left') transform += ' rotate(-90deg)';
            if (position === 'right') transform += ' rotate(90deg)';
          }

          const isClickable = isMyHand && isMyTurn && gamePhase === 'playing';

          return (
            <div 
              key={isMyHand ? `${card.suit}-${card.value}` : i} 
              style={{
                position: 'absolute',
                transform: transform,
                zIndex: i,
              }}
              onClick={() => isClickable && onCardClick(card)}
              className={isClickable ? 'cursor-pointer hover:scale-110 hover:-translate-y-2 transition-transform' : ''}
            >
              <Card card={isMyHand ? card : null} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Player;
