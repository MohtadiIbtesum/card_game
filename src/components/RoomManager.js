import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const BOT_NAMES = ["Vector", "Glitch", "Domino", "Rogue", "Cypher", "Jolt", "Hex", "Blaze"];

const RoomManager = ({ setRoomId }) => {
  const [inputRoomId, setInputRoomId] = useState('');
  const [error, setError] = useState('');
  const user = auth.currentUser;

  const createRoom = async () => {
    setError('');
    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const roomRef = doc(db, 'rooms', newRoomId);
    
    const avatarUrl = `https://api.dicebear.com/8.x/pixel-art/svg?seed=${encodeURIComponent(user.displayName)}`;

    const initialPlayers = [
      { uid: user.uid, name: user.displayName, isDummy: false, avatarUrl },
      { uid: 'dummy1', name: 'Waiting...', isDummy: true },
      { uid: 'dummy2', name: 'Waiting...', isDummy: true },
      { uid: 'dummy3', name: 'Waiting...', isDummy: true },
    ];

    try {
      await setDoc(roomRef, {
        players: initialPlayers,
        createdAt: serverTimestamp(),
        status: 'waiting',
        score: { team1: 0, team2: 0 },
        gameState: null,
      });
      setRoomId(newRoomId);
    } catch (err) {
      setError("Could not create room. Please try again.");
      console.error(err);
    }
  };

  const joinRoom = async (e) => {
    e.preventDefault();
    setError('');
    if (!inputRoomId) {
      setError('Please enter a room ID.');
      return;
    }

    const roomRef = doc(db, 'rooms', inputRoomId.toUpperCase());
    try {
      const roomSnap = await getDoc(roomRef);

      if (roomSnap.exists()) {
        const roomData = roomSnap.data();
        
        const emptySlotIndex = roomData.players.findIndex(p => p.isDummy && !p.isBot);

        if (emptySlotIndex !== -1) {
          if (!roomData.players.some(p => p.uid === user.uid)) {
            const avatarUrl = `https://api.dicebear.com/8.x/pixel-art/svg?seed=${encodeURIComponent(user.displayName)}`;
            const newPlayers = [...roomData.players];
            newPlayers[emptySlotIndex] = { uid: user.uid, name: user.displayName, isDummy: false, avatarUrl };
            await updateDoc(roomRef, {
              players: newPlayers
            });
          }
          setRoomId(inputRoomId.toUpperCase());
        } else {
          if (roomData.players.some(p => p.uid === user.uid)) {
            setRoomId(inputRoomId.toUpperCase()); // Allow re-joining
          } else {
            setError('This room is already full of players and bots.');
          }
        }
      } else {
        setError('Room not found.');
      }
    } catch (err) {
      setError("Could not join room. Please try again.");
      console.error(err);
    }
  };

  const handleSignOut = async () => {
    try {
      // Check if the user is currently in a room
      const currentRoomId = localStorage.getItem('gameRoomId');
      if (currentRoomId) {
        const roomRef = doc(db, 'rooms', currentRoomId);
        const roomSnap = await getDoc(roomRef);
        if (roomSnap.exists()) {
          const roomData = roomSnap.data();
          const playerIndex = roomData.players.findIndex(p => p.uid === user.uid);
          if (playerIndex !== -1) {
            const newPlayers = [...roomData.players];
            // Replace the player with an empty "Waiting..." slot
            newPlayers[playerIndex] = { uid: `dummy${playerIndex}`, name: 'Waiting...', isDummy: true };
            await updateDoc(roomRef, { players: newPlayers });
          }
        }
      }
    } catch (err) {
      console.error("Error removing player from room on sign out:", err);
    } finally {
      // Always sign the user out, even if there was an error updating the room
      await signOut(auth);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4 font-sans">
      <div className="w-full max-w-md bg-gray-800 border border-gray-700 p-8 rounded-xl shadow-2xl text-white text-center">
        <h2 className="text-3xl font-bold mb-2">
          Welcome, <span className="text-cyan-400">{user.displayName}!</span>
        </h2>
        <p className="text-gray-400 mb-8">Create a new game or join a friend's room.</p>
        
        {error && (
          <p className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded-md mb-4 text-center">
            {error}
          </p>
        )}

        <button 
          onClick={createRoom} 
          className="w-full bg-green-600 text-white font-bold p-3 rounded-md hover:bg-green-700 transition-colors duration-300 mb-6"
        >
          Create New Room
        </button>

        <form onSubmit={joinRoom} className="flex items-center">
          <input 
            type="text" 
            value={inputRoomId} 
            onChange={(e) => setInputRoomId(e.target.value)}
            placeholder="Enter Room ID" 
            className="flex-grow p-3 bg-gray-700 border border-gray-600 rounded-l-md focus:outline-none focus:ring-2 focus:ring-cyan-500 uppercase placeholder-gray-400" 
          />
          <button 
            type="submit" 
            className="bg-cyan-600 text-white font-bold p-3 rounded-r-md hover:bg-cyan-700 transition-colors"
          >
            Join
          </button>
        </form>

        <button 
          onClick={handleSignOut} 
          className="mt-8 text-sm text-gray-500 hover:text-gray-300 transition-colors"
        >
          Logout
        </button>
      </div>
    </div>
  );
};

export default RoomManager;
