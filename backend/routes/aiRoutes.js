// ===== AI ROUTES =====
// BloodFinder AI - AI Routes

const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/status', aiController.getAIStatus);
router.post('/chatbot', aiController.chatbotResponse);

// Private routes
router.post('/match-donors', protect, aiController.matchDonors);
router.post('/detect-fake', protect, aiController.detectFakeRequest);
router.post('/predict-priority', protect, aiController.predictPriority);
router.post('/voice', protect, aiController.voiceAI);

module.exports = router;