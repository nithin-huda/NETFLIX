const Title = require('./models/Title');
const WatchSpace = require('./models/WatchSpace');
const User = require('./models/User');
const Interaction = require('./models/Interaction');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function seed() {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/netflix_watch_spaces';
    await mongoose.connect(mongoUri);
    await Title.deleteMany({});
    await User.deleteMany({});
    await WatchSpace.deleteMany({});
    await Interaction.deleteMany({});
    
    // Create users with hashed passwords
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const admin = await User.create({ 
        email: 'admin@test.com', 
        passwordHash: hashedPassword, 
        displayName: 'Admin User', 
        role: 'admin'
    });
    
    const host = await User.create({ 
        email: 'host@test.com', 
        passwordHash: hashedPassword, 
        displayName: 'Host User', 
        role: 'host'
    });
    
    const viewer1 = await User.create({ 
        email: 'viewer1@test.com', 
        passwordHash: hashedPassword, 
        displayName: 'Viewer One', 
        role: 'viewer'
    });
    
    const viewer2 = await User.create({ 
        email: 'viewer2@test.com', 
        passwordHash: hashedPassword, 
        displayName: 'Viewer Two', 
        role: 'viewer'
    });
    
    // Create sample titles with full timelines (per PRD requirements)
    const title1 = await Title.create({
        name: 'Sample Movie',
        durationSeconds: 3600,
        genres: ['Sci-Fi', 'Action', 'Adventure'],
        videoAssetUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        timeline: [
            { ts: 0, type: 'character', text: 'Opening Scene', characterId: 'char_1' },
            { ts: 60, type: 'trivia', text: 'This scene was filmed in 8k resolution on location in Iceland.' },
            { ts: 120, type: 'trivia', text: 'The lead actor improvised this line during filming.' },
            { ts: 180, type: 'character', text: 'Detective Rios appears for the first time', characterId: 'char_2' },
            { ts: 300, type: 'variationPoint', variationId: 'v1', options: [
                { id: 'a', label: 'Original line', assetRef: 'sub_en_original' },
                { id: 'b', label: 'Localized joke', assetRef: 'sub_en_localized' }
            ]},
            { ts: 600, type: 'trivia', text: 'The soundtrack was composed by Hans Zimmer.' }
        ]
    });
    
    // Create WatchSpace
    const watchSpace = await WatchSpace.create({
        titleId: title1._id,
        hostUserId: host._id,
        status: 'live',
        participantIds: [host._id, viewer1._id, viewer2._id],
        settings: {
            maxParticipants: 25,
            aiVerbosity: 'normal',
            votingEnabled: true
        }
    });
    
    // Create sample interactions for recommendation engine
    await Interaction.create([
        { userId: host._id, titleId: title1._id, watchedSeconds: 3500, completed: true, rating: 5, createdAt: new Date() },
        { userId: viewer1._id, titleId: title1._id, watchedSeconds: 3600, completed: true, rating: 4, coWatchedWith: [host._id], createdAt: new Date() },
        { userId: viewer2._id, titleId: title1._id, watchedSeconds: 1800, completed: false, rating: 3, coWatchedWith: [host._id], createdAt: new Date() }
    ]);
    
    console.log('Database seeded successfully');
    console.log('Users created:', { admin: admin.email, host: host.email, viewers: [viewer1.email, viewer2.email] });
    console.log('Title created:', title1.name);
    console.log('WatchSpace created:', watchSpace._id);
    process.exit();
}

seed();
