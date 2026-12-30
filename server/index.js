require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');
const AIContentEngine = require('./services/aiContentEngine');
const authRoutes = require('./routes/auth');
const authMiddleware = require('./middleware/auth');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/v1/auth', authRoutes);

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// Socket.io JWT Auth
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return next(new Error('Authentication error'));
    socket.user = decoded;
    next();
  });
});

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/netflix_watch_spaces');

// --- REST API ---
app.post('/api/v1/watch-spaces', authMiddleware(['host', 'admin']), async (req, res) => {
    // Logic to create watch space...
    res.status(201).json({ watchSpaceId: 'ws_123', inviteCode: 'NX-4Q7K' });
});

app.post('/api/v1/watch-spaces/:id/ai/ask', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { userId, currentTs, question } = req.body;
    const answer = await AIContentEngine.getGroundedAnswer('t_1001', currentTs, question);
    res.json(answer);
});

// --- Socket.io ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.user.id);

    socket.on('room.join', ({ watchSpaceId }) => {
        socket.join(watchSpaceId);
        io.to(watchSpaceId).emit('room.presence.update', { action: 'joined', userId: socket.user.id });
    });

    socket.on('room.playback.update', (data) => {
        // RBAC check: only host can update
        if (socket.user.role !== 'host' && socket.user.role !== 'admin') return;
        io.to(data.watchSpaceId).emit('room.playback.update', data);
    });
});

server.listen(5000, () => console.log('Server running on port 5000'));

