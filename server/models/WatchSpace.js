const mongoose = require('mongoose');

const watchSpaceSchema = new mongoose.Schema({
  titleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Title' },
  hostUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['scheduled', 'live', 'ended'], default: 'scheduled' },
  participantIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  settings: {
    maxParticipants: Number,
    aiVerbosity: String,
    votingEnabled: Boolean
  },
  triggeredTrivia: [Number] // Timestamps of triggered trivia
}, { timestamps: true });

module.exports = mongoose.model('WatchSpace', watchSpaceSchema);
