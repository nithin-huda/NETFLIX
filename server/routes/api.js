const express = require('express');
const router = express.Router();

// Services
const AIContentEngine = require('../services/aiContentEngine');
const RecommendationEngine = require('../services/recommendationEngine');

/**
 * POST /api/v1/watch-spaces/:id/ai/ask
 * Body: { currentTs: Number, question: String }
 * Calls AIContentEngine.getGroundedAnswer(titleId, currentTs, question)
 */
router.post('/api/v1/watch-spaces/:id/ai/ask', async (req, res) => {
  try {
    const { id } = req.params; // watch‑space / title identifier
    const { currentTs, question } = req.body;
    if (typeof currentTs !== 'number' || typeof question !== 'string') {
      return res.status(400).json({ message: 'Invalid payload' });
    }
    const answer = await AIContentEngine.getGroundedAnswer(id, currentTs, question);
    res.json(answer);
  } catch (err) {
    console.error('AI ask error:', err);
    res.status(500).json({ message: err.message || 'Internal server error' });
  }
});

/**
 * GET /api/v1/recommendations/:userId
 * Calls RecommendationEngine.getRecommendations(userId)
 */
router.get('/api/v1/recommendations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const recommendations = await RecommendationEngine.getRecommendations(userId);
    res.json(recommendations);
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({ message: err.message || 'Internal server error' });
  }
});

module.exports = router;
