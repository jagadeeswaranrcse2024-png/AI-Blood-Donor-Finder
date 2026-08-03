// ===== REQUEST ROUTES =====
// BloodFinder AI - Blood Request Routes

const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/emergency/nearby', requestController.getNearbyEmergencyRequests);

// Private routes
router.route('/')
    .get(protect, requestController.getRequests)
    .post(protect, requestController.createRequest);

router.route('/:id')
    .get(protect, requestController.getRequest)
    .delete(protect, requestController.deleteRequest);

router.put('/:id/status', protect, requestController.updateRequestStatus);
router.put('/:id/donor-response', protect, requestController.updateDonorResponse);

module.exports = router;