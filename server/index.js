const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const ytSearch = require('yt-search');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // allow all for dev
    methods: ["GET", "POST"]
  }
});

// State
const rooms = {};

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
    
    // Initialize room if it doesn't exist
    if (!rooms[roomId]) {
      rooms[roomId] = {
        currentSong: null,
        isPlaying: false,
        currentTime: 0,
        lastUpdatedAt: Date.now()
      };
    }
    
    // Send current state to the joining user
    socket.emit('room-state', rooms[roomId]);
  });

  socket.on('search', async (query, callback) => {
    console.log('Search query:', query);
    try {
      const r = await ytSearch(query);
      const videos = r.videos.slice(0, 10).map(v => ({
        id: v.videoId,
        title: v.title,
        thumbnail: v.thumbnail,
        author: v.author.name,
        duration: v.timestamp
      }));
      callback({ success: true, videos });
    } catch (error) {
      console.error('Search error:', error);
      callback({ success: false, error: 'Search failed' });
    }
  });

  socket.on('play-song', ({ roomId, song }) => {
    if (rooms[roomId]) {
      rooms[roomId].currentSong = song;
      rooms[roomId].isPlaying = true;
      rooms[roomId].currentTime = 0;
      rooms[roomId].lastUpdatedAt = Date.now();
      
      io.to(roomId).emit('song-changed', song);
    }
  });

  socket.on('sync-state', ({ roomId, isPlaying, currentTime }) => {
    if (rooms[roomId]) {
      rooms[roomId].isPlaying = isPlaying;
      rooms[roomId].currentTime = currentTime;
      rooms[roomId].lastUpdatedAt = Date.now();
      
      // Broadcast to everyone ELSE in the room
      socket.to(roomId).emit('state-synced', { isPlaying, currentTime });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
