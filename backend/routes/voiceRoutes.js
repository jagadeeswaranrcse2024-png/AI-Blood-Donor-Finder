// ===== VOICE ROUTES =====
// BloodFinder AI - Voice Assistant Routes

const express = require('express');
const router = express.Router();
const voiceController = require('../controllers/voiceController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/commands', voiceController.getVoiceCommands);

// Private routes
router.post('/process', protect, voiceController.processVoiceCommand);
router.post('/tts', protect, voiceController.textToSpeech);
router.post('/stt', protect, voiceController.speechToText);

module.exports = router;