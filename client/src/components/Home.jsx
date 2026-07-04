import React, { useState } from 'react';
import { Music, ArrowRight, Plus } from 'lucide-react';

export default function Home({ onJoinRoom }) {
  const [roomId, setRoomId] = useState('');

  const createRoom = () => {
    const newRoom = Math.random().toString(36).substring(2, 9);
    onJoinRoom(newRoom);
  };

  const joinExisting = (e) => {
    e.preventDefault();
    if (roomId.trim()) {
      onJoinRoom(roomId.trim());
    }
  };

  return (
    <div className="home-container container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <Music size={48} color="#60a5fa" />
        <h1 className="home-title" style={{ margin: 0 }}>Sync-Tunes</h1>
      </div>
      <p className="home-subtitle">Listen to music together with your friends in real-time, no matter where you are.</p>
      
      <div className="home-actions">
        <button className="btn btn-primary" onClick={createRoom} style={{ width: '100%' }}>
          <Plus size={20} />
          Create New Room
        </button>
        
        <div className="divider">or</div>
        
        <form onSubmit={joinExisting} style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text" 
            className="input" 
            placeholder="Enter Room ID" 
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <ArrowRight size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}
