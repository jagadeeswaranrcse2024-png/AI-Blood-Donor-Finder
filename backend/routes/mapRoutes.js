// ===== MAP ROUTES =====
// BloodFinder AI - Map Routes

const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');

// Public routes
router.get('/donors', mapController.getDonorsOnMap);
router.get('/hospitals', mapController.getHospitalsOnMap);
router.get('/emergency', mapController.getEmergencyRequestsOnMap);
router.get('/geocode', mapController.geocodeAddress);
router.get('/directions', mapController.getDirections);

module.exports = router;