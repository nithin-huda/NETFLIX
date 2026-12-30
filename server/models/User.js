const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  displayName: { type: String, required: true },
  role: { type: String, enum: ['viewer', 'host', 'admin'], default: 'viewer' },
  subtitleLocale: { type: String, default: 'en' }
});

module.exports = mongoose.model('User', userSchema);
