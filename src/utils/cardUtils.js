import React, { useContext, useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { AuthContext } from '../contexts/AuthContext';
import Card from './Card';
import { suits, values } from '../utils/cards';

const GameRoom = ({ roomCode }) => {
  const { user } = useContext(AuthContext);
  const [roomData, setRoomData] = useState(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'rooms', roomCode), (snapshot) => {
      setRoomData(snapshot.data());
    });

    return () => unsub();
  }, [roomCode]);

  const handleJoin = async () => {
    const roomRef = doc(db, 'rooms', roomCode);
    if (!roomData.players.includes(user.username)) {
      await updateDoc(roomRef, {
        players: [...roomData.players, user.username],
      });
    }
  };

  if (!roomData) return <div>Loading room...</div>;

  return (
    <div className="container">
      <h2>Room: {roomCode}</h2>
      <p>Players: {roomData.players.join(', ')}</p>
      {!roomData.players.includes(user.username) && (
        <button onClick={handleJoin}>Join Game</button>
      )}
      <div style={{ marginTop: 20 }}>
        <h3>Deck:</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {roomData.deck.map((card, idx) => (
            <Card key={idx} card={card} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default GameRoom;
