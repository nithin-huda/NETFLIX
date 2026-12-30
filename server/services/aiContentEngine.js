const Title = require('../models/Title');

class AIContentEngine {
  static async getGroundedAnswer(titleId, currentTs, question) {
    const title = await Title.findById(titleId);
    if (!title) throw new Error('Title not found');

    // Simple RAG logic: find relevant markers near currentTs
    const context = title.timeline.filter(e => 
      e.ts >= currentTs - 60 && e.ts <= currentTs
    );

    // Mocking an LLM call with a grounded answer
    // In a real scenario, we'd send 'context' to GPT/Claude
    const answer = `Based on the scene at ${currentTs}s, we know: ${context.map(c => c.text).join(' ')}. To answer your question "${question}": this is a mock grounded response.`;
    
    return {
      answer,
      sourceEvents: context.map(c => c._id),
      generatedAt: new Date()
    };
  }

  static async getTrivia(titleId, currentTs) {
    const title = await Title.findById(titleId);
    if (!title) return null;
    return title.timeline.find(e => Math.floor(e.ts) === Math.floor(currentTs) && e.type === 'trivia');
  }
}

module.exports = AIContentEngine;
