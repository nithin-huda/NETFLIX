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
const Title = require('./models/Title');
const ChatMessage = require('./models/ChatMessage');
const Interaction = require('./models/Interaction');
const WatchSpace = require('./models/WatchSpace');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/v1/auth', authRoutes);
const apiRoutes = require('./routes/api');
app.use(apiRoutes);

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
    res.status(201).json({ watchSpaceId: 'ws_123', inviteCode: 'NX-4Q7K' });
});

app.post('/api/v1/watch-spaces/:id/ai/ask', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { userId, currentTs, question } = req.body;
    const answer = await AIContentEngine.getGroundedAnswer('t_1001', currentTs, question);
    res.json(answer);
});

app.get('/api/v1/titles/:titleId/timeline', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { titleId } = req.params;
    const { from, to } = req.query;
    const title = await Title.findById(titleId);
    if (!title) return res.status(404).json({ message: 'Title not found' });
    const filtered = title.timeline.filter(e => e.ts >= parseInt(from) && e.ts <= parseInt(to));
    res.json({ titleId, events: filtered });
});

// --- Socket.io ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.user.id);

    socket.on('room.join', async ({ watchSpaceId }) => {
        socket.join(watchSpaceId);
        const history = await ChatMessage.find({ watchSpaceId }).sort({ createdAt: -1 }).limit(50);
        socket.emit('room.chat.history', history);
        io.to(watchSpaceId).emit('room.presence.update', { action: 'joined', userId: socket.user.id });
    });

    socket.on('room.playback.update', async (data) => {
        if (socket.user.role !== 'host' && socket.user.role !== 'admin') return;
        
        // Logic to trigger trivia
        try {
            const watchSpace = await WatchSpace.findById(data.watchSpaceId);
            if (watchSpace) {
                const trivia = await AIContentEngine.getTrivia(watchSpace.titleId, data.positionSeconds);
                if (trivia && !watchSpace.triggeredTrivia.includes(Math.floor(data.positionSeconds))) {
                    watchSpace.triggeredTrivia.push(Math.floor(data.positionSeconds));
                    await watchSpace.save();
                    io.to(data.watchSpaceId).emit('room.ai.trivia', { 
                        eventId: 'trivia_' + Math.floor(data.positionSeconds), 
                        text: trivia.text, 
                        tsSeconds: data.positionSeconds 
                    });
                }
            }
        } catch (err) {
            console.error('Error in room.playback.update:', err);
        }
        
        io.to(data.watchSpaceId).emit('room.playback.update', data);
    });

    socket.on('room.sync.ping', (data) => {
        socket.emit('room.sync.pong', { clientSentAt: data.clientSentAt, serverReceivedAt: Date.now() });
    });

    socket.on('room.chat.message', async (data) => {
        const msg = await ChatMessage.create({ ...data, userId: socket.user.id });
        io.to(data.watchSpaceId).emit('room.chat.message', msg);
    });
    socket.on('room.variation.voteOpen', (data) => {
        io.to(data.watchSpaceId).emit('room.variation.voteOpen', data);
    });

    socket.on('room.variation.submitVote', (data) => {
        io.to(data.watchSpaceId).emit('room.variation.voteTally', data);
    });

    socket.on('room.variation.apply', (data) => {
        io.to(data.watchSpaceId).emit('room.variation.applied', data);
    });

});

if (require.main === module) {
  server.listen(5000, () => console.log('Server running on port 5000'));
}

module.exports = app;
