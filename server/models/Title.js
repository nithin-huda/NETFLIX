const mongoose = require('mongoose');

const titleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  durationSeconds: Number,
  genres: [String],
  videoAssetUrl: String,
  timeline: [{
    ts: Number,
    type: { type: String, enum: ['trivia', 'variationPoint', 'character'] },
    text: String,
    variationId: String,
    options: [{ id: String, label: String }]
  }]
});

module.exports = mongoose.model('Title', titleSchema);
