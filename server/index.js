require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');
const crypto = require('crypto');
const AIContentEngine = require('./services/aiContentEngine');
const RecommendationEngine = require('./services/recommendationEngine');
const authRoutes = require('./routes/auth');
const authMiddleware = require('./middleware/auth');
const jwt = require('jsonwebtoken');
const Title = require('./models/Title');
const ChatMessage = require('./models/ChatMessage');
const Interaction = require('./models/Interaction');
const WatchSpace = require('./models/WatchSpace');
const User = require('./models/User');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/v1/auth', authRoutes);

// Health check endpoint (Item 7)
app.get('/health', async (req, res) => {
    try {
        await mongoose.connection.db.admin().ping();
        res.json({ status: 'ok', mongodb: 'connected', timestamp: new Date().toISOString() });
    } catch (err) {
        res.status(503).json({ status: 'error', mongodb: 'disconnected', error: err.message });
    }
});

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

// Track host sockets for disconnect handling
const hostSockets = new Map(); // watchSpaceId -> socket.id

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/netflix_watch_spaces');

// --- REST API ---
// Item 1: Fix POST /api/v1/watch-spaces with real persistence
app.post('/api/v1/watch-spaces', authMiddleware(['host', 'admin']), async (req, res) => {
    const { titleId, maxParticipants = 25, aiVerbosity = 'normal', votingEnabled = false } = req.body;
    
    const title = await Title.findById(titleId);
    if (!title) return res.status(404).json({ message: 'Title not found' });
    
    // Generate unique invite code
    const inviteCode = 'NX-' + crypto.randomBytes(3).toString('toUpperCase').slice(0, 4);
    
    const watchSpace = await WatchSpace.create({
        titleId,
        hostUserId: req.user.id,
        settings: { maxParticipants, aiVerbosity, votingEnabled }
    });
    
    res.status(201).json({
        watchSpaceId: watchSpace._id,
        inviteCode,
        status: 'scheduled',
        hostUserId: req.user.id,
        createdAt: watchSpace.createdAt
    });
});

// Item 4: Admin Timeline Upload & Validation
app.post('/api/v1/admin/timelines/:titleId', authMiddleware(['admin']), (req, res) => {
    const { titleId } = req.params;
    const { timeline } = req.body;
    
    if (!Array.isArray(timeline)) {
        return res.status(400).json({ message: 'Invalid timeline: must be an array' });
    }
    
    for (const event of timeline) {
        if (typeof event.ts !== 'number' || event.ts < 0) {
            return res.status(400).json({ message: 'Invalid timeline event: invalid or negative timestamp' });
        }
        if (!['trivia', 'variationPoint', 'character'].includes(event.type)) {
            return res.status(400).json({ message: 'Invalid timeline event: unknown type' });
        }
        if (event.type === 'variationPoint' && (!event.options || event.options.length < 2)) {
            return res.status(400).json({ message: 'Invalid variation point: must have at least 2 options' });
        }
    }
    
    res.json({ message: 'Timeline validation passed (mock)' });
});

// Item 5: Session Analytics endpoint
app.get('/api/v1/watch-spaces/:id/analytics', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { id } = req.params;
    const watchSpace = await WatchSpace.findById(id);
    if (!watchSpace) return res.status(404).json({ message: 'WatchSpace not found' });
    
    const chatMessages = await ChatMessage.countDocuments({ watchSpaceId: id });
    const aiQuestions = await ChatMessage.countDocuments({ watchSpaceId: id, type: 'system' });
    
    res.json({
        watchSpaceId: id,
        durationSeconds: watchSpace.durationSeconds || 0,
        participants: watchSpace.participantIds?.length || 0,
        aiQuestions,
        triviaCardsSurfaced: watchSpace.triggeredTrivia?.length || 0,
        chatVolume: chatMessages
    });
});

// AI Q&A endpoint - update to use watchSpaceId to get title
app.post('/api/v1/watch-spaces/:id/ai/ask', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { id } = req.params;
    const { userId, currentTs, question } = req.body;
    
    const watchSpace = await WatchSpace.findById(id);
    if (!watchSpace) return res.status(404).json({ message: 'WatchSpace not found' });
    
    const answer = await AIContentEngine.getGroundedAnswer(watchSpace.titleId.toString(), currentTs, question);
    res.json(answer);
});

// Item 5: Recommendations endpoint
app.get('/api/v1/recommendations/:userId', authMiddleware(['viewer', 'host', 'admin']), async (req, res) => {
    const { userId } = req.params;
    const recommendations = await RecommendationEngine.getRecommendations(userId);
    res.json(recommendations);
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
        // Item 2: Fix field names - data.text -> body, data.user -> userId
        const chatData = {
            watchSpaceId: data.watchSpaceId,
            userId: socket.user.id,
            body: data.text || data.body || '',
            tsSeconds: data.tsSeconds || Date.now() / 1000
        };
        const msg = await ChatMessage.create(chatData);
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

    // Track host sockets for disconnect handling
    if (socket.user.role === 'host' || socket.user.role === 'admin') {
        // Store socket.id for the first room this host joins
        const roomName = `room_${socket.user.id}`;
        hostSockets.set(roomName, socket.id);
    }

    // Item 3: Host disconnect handling
    socket.on('disconnect', async () => {
        console.log('User disconnected:', socket.user.id);
        
        // Find which room(s) this was the host for
        for (const [roomId, socketId] of hostSockets.entries()) {
            if (socketId === socket.id) {
                console.log(`Host disconnected from room ${roomId}`);
                hostSockets.delete(roomId);
                
                // Pause playback and emit notification
                io.to(roomId).emit('room.hostDisconnected', { 
                    message: 'Host has disconnected. Playback paused.', 
                    timestamp: Date.now()
                });
                
                // Try to promote next participant as host
                const watchSpace = await WatchSpace.findById(roomId.replace('room_', ''));
                if (watchSpace && watchSpace.participantIds?.length > 0) {
                    const nextHostId = watchSpace.participantIds[0];
                    io.to(roomId).emit('room.newHost', { hostUserId: nextHostId });
                }
            }
        }
    });

});

if (require.main === module) {
  server.listen(5000, () => console.log('Server running on port 5000'));
}

module.exports = app;
