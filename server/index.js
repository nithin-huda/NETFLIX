require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');
const AIContentEngine = require('./services/aiContentEngine');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/netflix');

// --- REST API ---
app.post('/api/v1/watch-spaces', async (req, res) => {
    // Simplified creation for MVP
    res.status(201).json({ watchSpaceId: 'ws_123', inviteCode: 'NX-4Q7K' });
});

app.post('/api/v1/watch-spaces/:id/ai/ask', async (req, res) => {
    const { userId, currentTs, question } = req.body;
    const answer = await AIContentEngine.getGroundedAnswer('t_1001', currentTs, question);
    res.json(answer);
});

// --- Socket.io ---
io.on('connection', (socket) => {
    console.log('User connected');

    socket.on('room.join', ({ watchSpaceId }) => {
        socket.join(watchSpaceId);
    });

    socket.on('room.playback.update', (data) => {
        io.to(data.watchSpaceId).emit('room.playback.update', data);
    });
});

server.listen(5000, () => console.log('Server running on port 5000'));
