// ===== HOSPITAL ROUTES =====
// BloodFinder AI - Hospital Routes

const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/', hospitalController.getHospitals);
router.get('/:id', hospitalController.getHospital);
router.get('/:id/inventory', hospitalController.getBloodInventory);

// Private routes
router.post('/', protect, hospitalController.createHospital);
router.put('/:id/inventory', protect, hospitalController.updateBloodInventory);
router.get('/:id/requests', protect, hospitalController.getHospitalRequests);

module.exports = router;