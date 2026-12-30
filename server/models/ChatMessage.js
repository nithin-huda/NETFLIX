const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  watchSpaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'WatchSpace', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['chat', 'ai_answer', 'system'], default: 'chat' },
  body: { type: String, required: true },
  tsSeconds: Number
}, { timestamps: true });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
