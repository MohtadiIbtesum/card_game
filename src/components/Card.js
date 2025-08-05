import React from 'react';

const suitSymbols = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

const Card = ({ card, onClick }) => {
  if (!card) return null;

  const suit = card[0];
  const value = card.slice(1);
  const symbol = suitSymbols[suit];

  const isRed = suit === 'H' || suit === 'D';

  return (
    <div
      onClick={() => onClick && onClick(card)}
      style={{
        border: '1px solid #aaa',
        borderRadius: 6,
        width: 50,
        height: 70,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        margin: 4,
        cursor: onClick ? 'pointer' : 'default',
        background: '#fafafa',
        color: isRed ? 'red' : 'black',
        userSelect: 'none',
        fontWeight: 'bold',
        fontSize: 18,
        fontFamily: 'monospace',
      }}
    >
      {symbol}{value}
    </div>
  );
};

export default Card;
