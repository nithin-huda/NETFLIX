const Title = require('./models/Title');
const WatchSpace = require('./models/WatchSpace');
const User = require('./models/User');
const Interaction = require('./models/Interaction');
const mongoose = require('mongoose');

async function seed() {
  await mongoose.connect('mongodb://127.0.0.1:27017/netflix_watch_spaces');
  await Title.deleteMany({});
  await User.deleteMany({});
  
  const host = await User.create({ email: 'host@test.com', passwordHash: '$2a$10$xyz', displayName: 'Host', role: 'host' });
  
  await Title.create({
    name: 'Sample Movie',
    durationSeconds: 3600,
    genres: ['Sci-Fi', 'Action'],
    timeline: [
      { ts: 60, type: 'trivia', text: 'This scene was filmed in 8k.' },
      { ts: 120, type: 'variationPoint', variationId: 'v1', options: [{ id: 'a', label: 'Option A' }, { id: 'b', label: 'Option B' }] }
    ]
  });
  console.log('Database seeded');
  process.exit();
}

seed();
