// ===== MAP CONTROLLER =====
// BloodFinder AI - Map Controller

const User = require('../models/User');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');

// @desc    Get nearby donors on map
// @route   GET /api/maps/donors
// @access  Public
exports.getDonorsOnMap = async (req, res, next) => {
    try {
        const { lat, lng, radius = 50, bloodGroup } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({
                success: false,
                message: 'Latitude and longitude are required'
            });
        }

        let query = {
            isAvailable: true,
            isVerified: true,
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000
                }
            }
        };

        if (bloodGroup) {
            query.bloodGroup = bloodGroup;
        }

        const donors = await User.find(query)
            .select('firstName lastName bloodGroup location phone isAvailable totalDonations');

        // Format for map display
        const mapData = donors.map(donor => ({
            id: donor._id,
            type: 'donor',
            title: `${donor.firstName} ${donor.lastName}`,
            bloodGroup: donor.bloodGroup,
            phone: donor.phone,
            position: {
                lat: donor.location.coordinates[1],
                lng: donor.location.coordinates[0]
            },
            isAvailable: donor.isAvailable,
            totalDonations: donor.totalDonations
        }));

        res.status(200).json({
            success: true,
            count: mapData.length,
            data: mapData
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get nearby hospitals on map
// @route   GET /api/maps/hospitals
// @access  Public
exports.getHospitalsOnMap = async (req, res, next) => {
    try {
        const { lat, lng, radius = 50 } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({
                success: false,
                message: 'Latitude and longitude are required'
            });
        }

        const hospitals = await Hospital.find({
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000
                }
            }
        }).select('name address location bloodInventory isVerified phone');

        const mapData = hospitals.map(hospital => ({
            id: hospital._id,
            type: 'hospital',
            title: hospital.name,
            phone: hospital.phone,
            position: {
                lat: hospital.location.coordinates[1],
                lng: hospital.location.coordinates[0]
            },
            bloodInventory: hospital.bloodInventory,
            isVerified: hospital.isVerified
        }));

        res.status(200).json({
            success: true,
            count: mapData.length,
            data: mapData
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get nearby emergency requests on map
// @route   GET /api/maps/emergency
// @access  Public
exports.getEmergencyRequestsOnMap = async (req, res, next) => {
    try {
        const { lat, lng, radius = 50 } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({
                success: false,
                message: 'Latitude and longitude are required'
            });
        }

        const requests = await BloodRequest.find({
            isEmergency: true,
            status: { $in: ['pending', 'in-progress'] },
            'hospital.location': {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000
                }
            }
        }).select('patientName bloodGroup urgency unitsRequired hospital createdAt');

        const mapData = requests.map(request => ({
            id: request._id,
            type: 'emergency',
            title: `Emergency: ${request.bloodGroup} needed`,
            bloodGroup: request.bloodGroup,
            urgency: request.urgency,
            unitsRequired: request.unitsRequired,
            patientName: request.patientName,
            position: {
                lat: request.hospital.location.coordinates[1],
                lng: request.hospital.location.coordinates[0]
            },
            createdAt: request.createdAt
        }));

        res.status(200).json({
            success: true,
            count: mapData.length,
            data: mapData
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Geocode an address to coordinates
// @route   GET /api/maps/geocode
// @access  Public
exports.geocodeAddress = async (req, res, next) => {
    try {
        const { address } = req.query;

        if (!address) {
            return res.status(400).json({
                success: false,
                message: 'Address is required'
            });
        }

        // TODO: Integrate with Google Maps Geocoding API
        // const response = await axios.get(
        //     `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${process.env.GOOGLE_MAPS_API_KEY}`
        // );

        // For now, return a mock response
        res.status(200).json({
            success: true,
            message: 'Geocoding endpoint - integrate with Google Maps API',
            data: {
                address,
                coordinates: { lat: 0, lng: 0 }
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get directions between two points
// @route   GET /api/maps/directions
// @access  Public
exports.getDirections = async (req, res, next) => {
    try {
        const { origin, destination } = req.query;

        if (!origin || !destination) {
            return res.status(400).json({
                success: false,
                message: 'Origin and destination are required'
            });
        }

        // TODO: Integrate with Google Maps Directions API
        // const response = await axios.get(
        //     `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${process.env.GOOGLE_MAPS_API_KEY}`
        // );

        res.status(200).json({
            success: true,
            message: 'Directions endpoint - integrate with Google Maps API',
            data: {
                origin,
                destination
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;