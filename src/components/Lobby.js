import React, { useState } from 'react';
import { doc, setDoc, updateDoc, getDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';

function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for(let i=0; i<6; i++){
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const Lobby = ({ user, enterRoom }) => {
  const [joiningRoomId, setJoiningRoomId] = useState('');
  const [error, setError] = useState(null);
  const [createdRoomId, setCreatedRoomId] = useState(null);

  const createRoom = async () => {
    const roomId = generateRoomId();
    try {
      await setDoc(doc(db, 'rooms', roomId), {
        name: 'Room ' + roomId,
        players: [{
          uid: user.uid,
          displayName: user.displayName || 'Anonymous',
        }],
        status: 'waiting',
      });
      setCreatedRoomId(roomId);
      enterRoom(roomId);
    } catch (err) {
      setError('Failed to create room');
      console.error(err);
    }
  };

  const joinRoom = async () => {
    if (!joiningRoomId) return;
    setError(null);
    try {
      const roomRef = doc(db, 'rooms', joiningRoomId);
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) {
        setError('Room not found');
        return;
      }
      const roomData = roomSnap.data();
      if (roomData.players.length >= 4) {
        setError('Room is full');
        return;
      }
      // Add user to players list
      await updateDoc(roomRef, {
        players: arrayUnion({
          uid: user.uid,
          displayName: user.displayName || 'Anonymous',
        }),
      });
      enterRoom(joiningRoomId);
    } catch (err) {
      setError('Failed to join room');
      console.error(err);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Welcome, {user.displayName || 'Player'}</h2>

      <button onClick={createRoom}>Create New Room</button>

      {createdRoomId && <p>Room created! Your Room ID: <b>{createdRoomId}</b></p>}

      <hr />

      <div>
        <input
          placeholder="Enter Room ID to Join"
          value={joiningRoomId}
          onChange={(e) => setJoiningRoomId(e.target.value.toUpperCase())}
          maxLength={7}
          style={{ textTransform: 'uppercase' }}
        />
        <button onClick={joinRoom}>Join Room</button>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
};

export default Lobby;
