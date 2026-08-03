// ===== HOSPITAL CONTROLLER =====
// BloodFinder AI - Hospital Controller
// @ts-nocheck

const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');

// @desc    Get all hospitals
// @route   GET /api/hospitals
// @access  Public
exports.getHospitals = async (req, res, next) => {
    try {
        const { lat, lng, radius = 50, limit = 20 } = req.query;

        let query = {};

        // Geospatial query if coordinates provided
        if (lat && lng) {
            query.location = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000
                }
            };
        }

        const hospitals = await Hospital.find(query)
            .select('name email phone address location bloodInventory isVerified licenseNumber contactPerson')
            .limit(parseInt(limit));

        // Calculate distance for each hospital
        const hospitalsWithDistance = hospitals.map(hospital => {
            let distance = null;
            if (lat && lng && hospital.location && hospital.location.coordinates) {
                const [hospLng, hospLat] = hospital.location.coordinates;
                distance = calculateDistance(parseFloat(lat), parseFloat(lng), hospLat, hospLng);
            }
            return {
                ...hospital.toObject(),
                distance: distance ? `${distance.toFixed(1)} km` : 'Unknown'
            };
        });

        res.status(200).json({
            success: true,
            count: hospitalsWithDistance.length,
            data: hospitalsWithDistance
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single hospital
// @route   GET /api/hospitals/:id
// @access  Public
exports.getHospital = async (req, res, next) => {
    try {
        const hospital = await Hospital.findById(req.params.id);

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        res.status(200).json({
            success: true,
            data: hospital
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get hospital blood inventory
// @route   GET /api/hospitals/:id/inventory
// @access  Public
exports.getBloodInventory = async (req, res, next) => {
    try {
        const hospital = await Hospital.findById(req.params.id)
            .select('name bloodInventory');

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                hospital: hospital.name,
                inventory: hospital.bloodInventory
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update blood inventory
// @route   PUT /api/hospitals/:id/inventory
// @access  Private (Hospital or Admin)
exports.updateBloodInventory = async (req, res, next) => {
    try {
        const { bloodGroup, quantity } = req.body;

        const hospital = await Hospital.findById(req.params.id);

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        // Find existing inventory item or create new
        const existingItem = hospital.bloodInventory.find(
            item => item.bloodGroup === bloodGroup
        );

        if (existingItem) {
            existingItem.quantity = quantity;
            existingItem.lastUpdated = Date.now();
        } else {
            hospital.bloodInventory.push({
                bloodGroup,
                quantity,
                lastUpdated: Date.now()
            });
        }

        await hospital.save();

        res.status(200).json({
            success: true,
            message: 'Blood inventory updated',
            data: hospital.bloodInventory
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get hospital requests
// @route   GET /api/hospitals/:id/requests
// @access  Private (Hospital or Admin)
exports.getHospitalRequests = async (req, res, next) => {
    try {
        const requests = await BloodRequest.find({ 'hospital.name': { $regex: new RegExp(req.params.id, 'i') } })
            .populate('requester', 'firstName lastName phone')
            .sort('-createdAt');

        // Also try by hospital ID if it's a valid ObjectId
        if (requests.length === 0) {
            try {
                const requestsById = await BloodRequest.find({ 'hospital._id': req.params.id })
                    .populate('requester', 'firstName lastName phone')
                    .sort('-createdAt');
                requests.push(...requestsById);
            } catch (e) {
                // Ignore if not a valid ObjectId
            }
        }

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new hospital
// @route   POST /api/hospitals
// @access  Private (Admin)
exports.createHospital = async (req, res, next) => {
    try {
        const hospital = await Hospital.create(req.body);

        res.status(201).json({
            success: true,
            data: hospital
        });
    } catch (error) {
        next(error);
    }
};

// Helper function to calculate distance
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

module.exports = exports;