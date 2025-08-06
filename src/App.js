import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

import Auth from './components/Auth';
import RoomManager from './components/RoomManager';
import GameBoard from './components/GameBoard';

function App() {
  const [user, setUser] = useState(null);
  // On initial load, try to get the roomId from localStorage
  const [roomId, setRoomId] = useState(() => localStorage.getItem('gameRoomId'));
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Effect to handle user authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Effect to save the roomId to localStorage whenever it changes
  useEffect(() => {
    if (roomId) {
      localStorage.setItem('gameRoomId', roomId);
    } else {
      localStorage.removeItem('gameRoomId');
    }
  }, [roomId]);

  // Effect to listen for game data when a roomId is set
  useEffect(() => {
    if (!roomId || !user) {
      setGame(null); // Clear game data if user leaves room
      return;
    }

    const roomRef = doc(db, 'rooms', roomId);
    const unsubscribe = onSnapshot(roomRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setGame(docSnap.data());
        } else {
          setError("The room you were in no longer exists.");
          setRoomId(null);
        }
      },
      (err) => {
        console.error("Firestore listener error:", err);
        setError("Could not connect to the game room.");
      }
    );

    return () => unsubscribe();
  }, [roomId, user]);

  const renderContent = () => {
    if (loading) {
      return <div className="w-screen h-screen bg-gray-900 flex items-center justify-center text-white font-bold text-xl">Loading...</div>;
    }

    if (error) {
       return <div className="w-full h-full bg-red-900 flex flex-col items-center justify-center text-white text-xl p-4">
        <p>An Error Occurred</p>
        <p className="text-base mt-2 text-red-300">{error}</p>
        <button onClick={() => { setError(null); setRoomId(null); }} className="mt-4 px-4 py-2 bg-gray-800/70 rounded-lg">Go Back</button>
      </div>;
    }

    if (user) {
      if (roomId && game) {
        // Only render GameBoard if we have a user, a room ID, AND the game data
        return <GameBoard game={game} user={user} roomId={roomId} setRoomId={setRoomId} />;
      } else if (roomId && !game) {
        // Handle the brief moment of loading the game data after joining a room
        return <div className="w-screen h-screen bg-gray-900 flex items-center justify-center text-white font-bold text-xl">Loading Room...</div>;
      } else {
        // If the user is logged in but not in a room, show the RoomManager
        return <RoomManager setRoomId={setRoomId} />;
      }
    }
    
    // If no user, show the authentication screen
    return <Auth />;
  };

  return (
    <div className="w-screen h-screen font-sans bg-gray-900">
      {renderContent()}
    </div>
  );
}

export default App;
