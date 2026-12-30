const ChatMessage = require('../models/ChatMessage');
const { Server } = require('socket.io');

module.exports = (io) => {
    io.on('connection', (socket) => {
        socket.on('room.join', async ({ watchSpaceId }) => {
            socket.join(watchSpaceId);
            const history = await ChatMessage.find({ watchSpaceId }).sort({ createdAt: -1 }).limit(50);
            socket.emit('room.chat.history', history);
        });

        socket.on('room.playback.update', (data) => {
            io.to(data.watchSpaceId).emit('room.playback.update', data);
        });

        socket.on('room.chat.message', async (data) => {
            const msg = await ChatMessage.create({ ...data, userId: socket.user.id });
            io.to(data.watchSpaceId).emit('room.chat.message', msg);
        });
        
        socket.on('room.sync.ping', (data) => {
            socket.emit('room.sync.pong', { clientSentAt: data.clientSentAt, serverReceivedAt: Date.now() });
        });
    });
};
