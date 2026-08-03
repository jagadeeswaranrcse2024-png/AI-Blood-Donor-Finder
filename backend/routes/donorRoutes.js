// ===== DONOR ROUTES =====
// BloodFinder AI - Donor Routes

const express = require('express');
const router = express.Router();
const donorController = require('../controllers/donorController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/search', donorController.findDonors);
router.get('/:id', donorController.getDonor);

// Private routes
router.get('/', protect, donorController.getAllDonors);
router.put('/availability', protect, donorController.updateAvailability);
router.get('/history', protect, donorController.getDonationHistory);
router.get('/stats', protect, donorController.getDonorStats);

module.exports = router;