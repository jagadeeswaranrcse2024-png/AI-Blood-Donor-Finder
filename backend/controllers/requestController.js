// ===== REQUEST CONTROLLER =====
// BloodFinder AI - Blood Request Controller
// @ts-nocheck

const BloodRequest = require('../models/BloodRequest');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Create a new blood request
// @route   POST /api/requests
// @access  Private
exports.createRequest = async (req, res, next) => {
    try {
        const {
            patientName,
            patientAge,
            bloodGroup,
            unitsRequired,
            hospital,
            urgency,
            requiredBy,
            medicalReason,
            isEmergency
        } = req.body;

        const request = await BloodRequest.create({
            requester: req.user.id,
            patientName,
            patientAge,
            bloodGroup,
            unitsRequired,
            hospital,
            urgency,
            requiredBy,
            medicalReason,
            isEmergency: isEmergency || false
        });

        // Create notification for the requester
        await Notification.create({
            recipient: req.user.id,
            title: 'Blood Request Submitted',
            message: `Your request for ${bloodGroup} blood has been submitted successfully.`,
            type: 'push',
            category: 'request',
            relatedRequest: request._id
        });

        // TODO: Trigger AI donor matching and fake request detection
        // TODO: Send emergency alerts via Socket.IO if isEmergency

        res.status(201).json({
            success: true,
            message: 'Blood request created successfully',
            data: request
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all blood requests (admin/hospital view)
// @route   GET /api/requests
// @access  Private
exports.getRequests = async (req, res, next) => {
    try {
        const { status, urgency, bloodGroup, isEmergency, limit = 50 } = req.query;

        let query = {};

        if (status) query.status = status;
        if (urgency) query.urgency = urgency;
        if (bloodGroup) query.bloodGroup = bloodGroup;
        if (isEmergency !== undefined) query.isEmergency = isEmergency === 'true';

        // For non-admin users, only show their own requests
        if (req.user.role !== 'admin') {
            query.requester = req.user.id;
        }

        const requests = await BloodRequest.find(query)
            .populate('requester', 'firstName lastName phone email')
            .sort('-createdAt')
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single blood request
// @route   GET /api/requests/:id
// @access  Private
exports.getRequest = async (req, res, next) => {
    try {
        const request = await BloodRequest.findById(req.params.id)
            .populate('requester', 'firstName lastName phone email')
            .populate('matchedDonors.donor', 'firstName lastName phone bloodGroup');

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check authorization
        if (req.user.role !== 'admin' && request.requester._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this request'
            });
        }

        res.status(200).json({
            success: true,
            data: request
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update blood request status
// @route   PUT /api/requests/:id/status
// @access  Private
exports.updateRequestStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        const request = await BloodRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check authorization
        if (req.user.role !== 'admin' && request.requester._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this request'
            });
        }

        request.status = status;
        await request.save();

        // Create notification
        await Notification.create({
            recipient: request.requester,
            title: 'Request Status Updated',
            message: `Your blood request status has been updated to: ${status}`,
            type: 'push',
            category: 'request',
            relatedRequest: request._id
        });

        res.status(200).json({
            success: true,
            message: 'Request status updated',
            data: request
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update donor response to a request
// @route   PUT /api/requests/:id/donor-response
// @access  Private
exports.updateDonorResponse = async (req, res, next) => {
    try {
        const { status } = req.body;

        const request = await BloodRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check if donor already responded
        const existingResponse = request.matchedDonors.find(
            d => d.donor.toString() === req.user.id
        );

        if (existingResponse) {
            existingResponse.status = status;
            existingResponse.respondedAt = Date.now();
        } else {
            request.matchedDonors.push({
                donor: req.user.id,
                status,
                respondedAt: Date.now()
            });
        }

        await request.save();

        // Create notification for requester
        await Notification.create({
            recipient: request.requester,
            title: 'Donor Response',
            message: `A donor has responded to your blood request with status: ${status}`,
            type: 'push',
            category: 'request',
            relatedRequest: request._id
        });

        res.status(200).json({
            success: true,
            message: 'Donor response recorded',
            data: request
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get nearby emergency requests
// @route   GET /api/requests/emergency/nearby
// @access  Public
exports.getNearbyEmergencyRequests = async (req, res, next) => {
    try {
        const { lat, lng, radius = 50, limit = 20 } = req.query;

        let query = {
            isEmergency: true,
            status: { $in: ['pending', 'in-progress'] }
        };

        if (lat && lng) {
            query['hospital.location'] = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: radius * 1000
                }
            };
        }

        const requests = await BloodRequest.find(query)
            .populate('requester', 'firstName lastName phone')
            .sort('-createdAt')
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a blood request
// @route   DELETE /api/requests/:id
// @access  Private
exports.deleteRequest = async (req, res, next) => {
    try {
        const request = await BloodRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Request not found'
            });
        }

        // Check authorization
        if (req.user.role !== 'admin' && request.requester.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this request'
            });
        }

        await request.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Request deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;