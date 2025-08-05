import React, { useEffect, useState } from 'react';
import {
  doc,
  getDoc,
  updateDoc,
  onSnapshot,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../firebase';

import { generateDeck, shuffleDeck, dealCards } from '../utils/deck';

const GameRoom = ({ roomId, user, leaveRoom }) => {
  const [room, setRoom] = useState(null);
  const [player, setPlayer] = useState(null);
  const [hand, setHand] = useState([]);
  const [bids, setBids] = useState({});
  const [trump, setTrump] = useState(null);
  const [selectedBid, setSelectedBid] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!roomId || !user?.uid) return;

    const joinRoom = async () => {
      const roomRef = doc(db, 'rooms', roomId);

      try {
        await updateDoc(roomRef, {
          players: arrayUnion({
            uid: user.uid,
            displayName: user.displayName || 'Anonymous',
          }),
        });
      } catch (err) {
        setError('Failed to join room');
        console.error(err);
      }
    };

    joinRoom();

    const unsub = onSnapshot(doc(db, 'rooms', roomId), (docSnap) => {
      if (!docSnap.exists()) {
        setError('Room does not exist');
        setRoom(null);
        return;
      }

      const data = docSnap.data();
      setRoom(data);

      if (data.players) {
        const me = data.players.find((p) => p.uid === user.uid);
        setPlayer(me || null);
        if (data.hands && data.hands[user.uid]) {
          setHand(data.hands[user.uid]);
        } else {
          setHand([]);
        }
        if (data.bids) setBids(data.bids);
        else setBids({});
        if (data.trump) setTrump(data.trump);
        else setTrump(null);
      }
    });

    return () => unsub();
  }, [roomId, user?.uid]);

  const startGame = async () => {
    if (!room || !room.players || room.players.length < 4) {
      alert('Need 4 players to start the game.');
      return;
    }

    const deck = shuffleDeck(generateDeck());
    const playerIds = room.players.map((p) => p.uid);
    const hands = dealCards(deck, playerIds);

    await updateDoc(doc(db, 'rooms', roomId), {
      hands,
      bids: {},
      trump: null,
      status: 'bidding',
    });
  };

  const placeBid = async () => {
    if (!selectedBid || Number(selectedBid) < 16 || Number(selectedBid) > 28) {
      alert('Bid must be between 16 and 28');
      return;
    }

    const updatedBids = { ...bids, [user.uid]: selectedBid };
    await updateDoc(doc(db, 'rooms', roomId), { bids: updatedBids });

    if (Object.keys(updatedBids).length === room.players.length) {
      const maxBid = Math.max(...Object.values(updatedBids).map(Number));
      const winnerUid = Object.keys(updatedBids).find(
        (uid) => Number(updatedBids[uid]) === maxBid
      );
      const trumpSuit = prompt('Enter trump suit (S, H, D, C):');
      await updateDoc(doc(db, 'rooms', roomId), {
        trump: { suit: trumpSuit.toUpperCase(), by: winnerUid },
        status: 'trump-set',
      });
    }
  };

  return (
    <div className="container">
      <h2>Room: {room?.name || roomId}</h2>

      <button onClick={leaveRoom} style={{ marginBottom: '10px' }}>
        Leave Room
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {room?.status === 'waiting' && room.players?.length === 4 && player?.uid === room.players[0].uid && (
        <button onClick={startGame}>Start Game</button>
      )}

      {room?.status === 'waiting' && room.players?.length < 4 && (
        <p>Waiting for players to join... ({room.players?.length || 0}/4)</p>
      )}

      {room?.status === 'bidding' && !bids[user.uid] && (
        <div>
          <h3>Place your bid (16-28):</h3>
          <input
            type="number"
            min="16"
            max="28"
            value={selectedBid}
            onChange={(e) => setSelectedBid(e.target.value)}
          />
          <button onClick={placeBid}>Submit Bid</button>
        </div>
      )}

      {room?.status === 'trump-set' && trump && (
        <h3>Trump: {trump.suit} (by {trump.by === user.uid ? 'You' : trump.by})</h3>
      )}

      {hand.length > 0 && (
        <div>
          <h3>Your Hand:</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {hand.map((card, idx) => (
              <div
                key={idx}
                style={{
                  padding: '10px',
                  border: '1px solid black',
                  borderRadius: '5px',
                  background: '#fff',
                }}
              >
                {card}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default GameRoom;
