const Interaction = require('../models/Interaction');
const Title = require('../models/Title');

class RecommendationEngine {
  static async getRecommendations(userId) {
    // Basic content-based filtering (mock)
    const interactions = await Interaction.find({ userId }).populate('titleId');
    const genres = interactions.map(i => i.titleId.genres).flat();
    
    // Suggest titles with matching genres that haven't been watched
    return await Title.find({ genres: { $in: genres } }).limit(5);
  }
}

module.exports = RecommendationEngine;
