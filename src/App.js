import React, { useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

import AuthPage from './components/AuthPage';
import Lobby from './components/Lobby';
import GameRoom from './components/GameRoom';

function App() {
  const [user, setUser] = useState(null);
  const [roomId, setRoomId] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setRoomId(null); // Clear room on logout
      }
    });
    return () => unsub();
  }, []);

  const enterRoom = (id) => {
    setRoomId(id);
  };

  const leaveRoom = () => {
    setRoomId(null);
  };

  if (!user) {
    return <AuthPage />;
  }

  if (!roomId) {
    // Show lobby to create or join room
    return <Lobby user={user} enterRoom={enterRoom} />;
  }

  // When roomId is set, show game room
  return <GameRoom roomId={roomId} user={user} leaveRoom={leaveRoom} />;
}

export default App;
