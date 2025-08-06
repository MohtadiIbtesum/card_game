import React from 'react';

const Card = ({ card, style }) => {
  // A professional, styled card back
  const faceDownBg = "bg-[url('data:image/svg+xml,%3csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\" viewBox=\"0 0 100 100\"%3e%3crect width=\"100\" height=\"100\" fill=\"none\"/%3e%3cpath d=\"M-10,10L10,-10 M90,110L110,90\" stroke=\"rgba(255,255,255,0.1)\" stroke-width=\"2\"/%3e%3c/svg%3e')]";
  
  if (!card) {
    return (
      <div
        className={`w-20 h-28 bg-gradient-to-br from-blue-600 to-indigo-800 rounded-lg border-2 border-blue-400 shadow-lg ${faceDownBg}`}
        style={style}
      ></div>
    );
  }

  const colorClass = (card.suit === '♥' || card.suit === '♦') ? 'text-red-600' : 'text-black';
  // A subtle linen texture for the card face
  const faceUpBg = "bg-[url('data:image/svg+xml,%3csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\" viewBox=\"0 0 100 100\"%3e%3crect width=\"100\" height=\"100\" fill=\"none\"/%3e%3cpath d=\"M0,50L100,50 M50,0L50,100\" stroke=\"rgba(0,0,0,0.05)\" stroke-width=\"1\"/%3e%3c/svg%3e')]";

  return (
    <div
      className={`w-20 h-28 bg-white rounded-lg shadow-lg flex flex-col justify-between p-2 font-bold text-2xl ${colorClass} ${faceUpBg}`}
      style={style}
    >
      {/* Top-left value and suit */}
      <span className="select-none">{card.value}{card.suit}</span>
      {/* Bottom-right value and suit, rotated */}
      <span className="self-end rotate-180 select-none">{card.value}{card.suit}</span>
    </div>
  );
};

export default Card;
