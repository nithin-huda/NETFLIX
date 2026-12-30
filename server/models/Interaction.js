const mongoose = require('mongoose');

const interactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  titleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Title', required: true },
  watchedSeconds: Number,
  completed: Boolean,
  rating: { type: Number, min: 1, max: 5 },
  coWatchedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

module.exports = mongoose.model('Interaction', interactionSchema);
