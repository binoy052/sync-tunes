import React, { useState, useEffect } from 'react';
import Home from './components/Home';
import Room from './components/Room';

function App() {
  const [roomId, setRoomId] = useState(null);

  // Check URL for room ID
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      setRoomId(room);
    }
  }, []);

  const handleJoinRoom = (id) => {
    setRoomId(id);
    window.history.pushState({}, '', `?room=${id}`);
  };

  const handleLeaveRoom = () => {
    setRoomId(null);
    window.history.pushState({}, '', '/');
  };

  return (
    <>
      {roomId ? (
        <Room roomId={roomId} onLeave={handleLeaveRoom} />
      ) : (
        <Home onJoinRoom={handleJoinRoom} />
      )}
    </>
  );
}

export default App;
