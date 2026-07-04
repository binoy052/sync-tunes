import React, { useState, useEffect, useRef } from 'react';
import { LogOut, Search as SearchIcon, Play, Pause, Copy, Check } from 'lucide-react';
import YouTube from 'react-youtube';
import { socket } from '../socket';

export default function Room({ roomId, onLeave }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const playerRef = useRef(null);
  const isSeekingRef = useRef(false);
  const lastSyncTimeRef = useRef(Date.now());

  useEffect(() => {
    socket.emit('join-room', roomId);

    socket.on('room-state', (state) => {
      console.log('Room state:', state);
      if (state.currentSong) setCurrentSong(state.currentSong);
      setIsPlaying(state.isPlaying);
      if (playerRef.current && state.currentTime > 0) {
        playerRef.current.seekTo(state.currentTime, true);
      }
    });

    socket.on('song-changed', (song) => {
      setCurrentSong(song);
      setIsPlaying(true);
    });

    socket.on('state-synced', (state) => {
      isSeekingRef.current = true;
      setIsPlaying(state.isPlaying);
      
      if (playerRef.current) {
        if (state.isPlaying) {
          playerRef.current.playVideo();
        } else {
          playerRef.current.pauseVideo();
        }
        
        const currentLocal = playerRef.current.getCurrentTime() || 0;
        if (Math.abs(currentLocal - state.currentTime) > 2) {
          playerRef.current.seekTo(state.currentTime, true);
        }
      }
      setTimeout(() => { isSeekingRef.current = false; }, 500);
    });

    return () => {
      socket.off('room-state');
      socket.off('song-changed');
      socket.off('state-synced');
    };
  }, [roomId]);

  // Sync interval
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      if (isPlaying && playerRef.current && now - lastSyncTimeRef.current > 5000 && !isSeekingRef.current) {
        lastSyncTimeRef.current = now;
        socket.emit('sync-state', { roomId, isPlaying: true, currentTime: playerRef.current.getCurrentTime() });
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [isPlaying, roomId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setSearching(true);
    socket.emit('search', query, (res) => {
      setSearching(false);
      if (res.success) {
        setResults(res.videos);
      }
    });
  };

  const handlePlaySong = (song) => {
    socket.emit('play-song', { roomId, song });
    setCurrentSong(song);
    setIsPlaying(true);
  };

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const onReady = (event) => {
    playerRef.current = event.target;
    if (isPlaying) {
      playerRef.current.playVideo();
    }
  };

  const handlePlay = () => {
    if (isSeekingRef.current) return;
    setIsPlaying(true);
    socket.emit('sync-state', { roomId, isPlaying: true, currentTime: playerRef.current?.getCurrentTime() || 0 });
  };

  const handlePause = () => {
    if (isSeekingRef.current) return;
    setIsPlaying(false);
    socket.emit('sync-state', { roomId, isPlaying: false, currentTime: playerRef.current?.getCurrentTime() || 0 });
  };

  return (
    <div className="container">
      <div className="room-header">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="btn btn-secondary" onClick={onLeave} style={{ padding: '0.5rem' }}>
            <LogOut size={20} />
          </button>
          <h2>Room</h2>
        </div>
        
        <div className="room-id-badge" onClick={copyRoomId} title="Copy Room ID">
          {roomId}
          {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
        </div>
      </div>

      <div className="main-content">
        <div className="player-section">
          <div className="player-wrapper">
            {currentSong ? (
              <YouTube
                videoId={currentSong.id}
                className="react-player"
                opts={{
                  width: '100%',
                  height: '100%',
                  playerVars: {
                    autoplay: isPlaying ? 1 : 0,
                    disablekb: 1,
                  },
                }}
                onReady={onReady}
                onPlay={handlePlay}
                onPause={handlePause}
              />
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                Search for a song and click play to start
              </div>
            )}
          </div>
          
          {currentSong && (
            <div className="now-playing">
              <h3>{currentSong.title}</h3>
              <p>{currentSong.author}</p>
            </div>
          )}
        </div>

        <div className="search-section">
          <form className="search-bar" onSubmit={handleSearch}>
            <input 
              type="text" 
              className="input" 
              placeholder="Search YouTube..." 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ border: 'none', background: 'transparent' }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }} disabled={searching}>
              <SearchIcon size={20} />
            </button>
          </form>

          <div className="search-results">
            {searching ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Searching...</div>
            ) : results.length > 0 ? (
              results.map(video => (
                <div key={video.id} className="song-card" onClick={() => handlePlaySong(video)}>
                  <img src={video.thumbnail} alt={video.title} />
                  <div className="song-info">
                    <div className="song-title" title={video.title}>{video.title}</div>
                    <div className="song-author">{video.author}</div>
                    <div className="song-duration">{video.duration}</div>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '0.5rem', borderRadius: '50%' }}>
                    <Play size={16} />
                  </button>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                No results. Try searching for a song!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
