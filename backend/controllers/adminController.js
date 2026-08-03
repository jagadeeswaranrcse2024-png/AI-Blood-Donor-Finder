// ===== ADMIN CONTROLLER =====
// BloodFinder AI - Admin Controller

const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const Hospital = require('../models/Hospital');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private (Admin)
exports.getSystemStats = async (req, res, next) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalDonors = await User.countDocuments({ role: 'donor' });
        const totalHospitals = await User.countDocuments({ role: 'hospital' });
        const totalAdmins = await User.countDocuments({ role: 'admin' });
        const totalRequests = await BloodRequest.countDocuments();
        const totalEmergencyRequests = await BloodRequest.countDocuments({ isEmergency: true });
        const totalDonations = await Donation.countDocuments();
        const totalHospitalsInDb = await Hospital.countDocuments();
        const totalNotifications = await Notification.countDocuments();
        const totalFeedback = await Feedback.countDocuments();

        // Requests by status
        const requestsByStatus = await BloodRequest.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);

        // Requests by urgency
        const requestsByUrgency = await BloodRequest.aggregate([
            { $group: { _id: '$urgency', count: { $sum: 1 } } }
        ]);

        // Blood group distribution for requests
        const requestsByBloodGroup = await BloodRequest.aggregate([
            { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);

        // Monthly donation stats
        const monthlyDonations = await Donation.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: '$donationDate' },
                        month: { $month: '$donationDate' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 }
        ]);

        res.status(200).json({
            success: true,
            data: {
                users: {
                    total: totalUsers,
                    donors: totalDonors,
                    hospitals: totalHospitals,
                    admins: totalAdmins
                },
                requests: {
                    total: totalRequests,
                    emergency: totalEmergencyRequests,
                    byStatus: requestsByStatus,
                    byUrgency: requestsByUrgency,
                    byBloodGroup: requestsByBloodGroup
                },
                donations: {
                    total: totalDonations,
                    monthly: monthlyDonations
                },
                hospitals: totalHospitalsInDb,
                notifications: totalNotifications,
                feedback: totalFeedback
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getUsers = async (req, res, next) => {
    try {
        const { role, isVerified, limit = 100, page = 1 } = req.query;

        let query = {};

        if (role) query.role = role;
        if (isVerified !== undefined) query.isVerified = isVerified === 'true';

        const users = await User.find(query)
            .select('firstName lastName email phone role bloodGroup isAvailable isVerified totalDonations createdAt')
            .sort('-createdAt')
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            data: users
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single user
// @route   GET /api/admin/users/:id
// @access  Private (Admin)
exports.getUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('matchedDonors.donor', 'firstName lastName');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user (admin)
// @route   PUT /api/admin/users/:id
// @access  Private (Admin)
exports.updateUser = async (req, res, next) => {
    try {
        const { firstName, lastName, email, phone, role, bloodGroup, isAvailable, isVerified, address } = req.body;

        const fieldsToUpdate = {};
        if (firstName) fieldsToUpdate.firstName = firstName;
        if (lastName) fieldsToUpdate.lastName = lastName;
        if (email) fieldsToUpdate.email = email;
        if (phone) fieldsToUpdate.phone = phone;
        if (role) fieldsToUpdate.role = role;
        if (bloodGroup) fieldsToUpdate.bloodGroup = bloodGroup;
        if (isAvailable !== undefined) fieldsToUpdate.isAvailable = isAvailable;
        if (isVerified !== undefined) fieldsToUpdate.isVerified = isVerified;
        if (address) fieldsToUpdate.address = address;

        const user = await User.findByIdAndUpdate(req.params.id, fieldsToUpdate, {
            new: true,
            runValidators: true
        }).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'User updated',
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent deleting the last admin
        if (user.role === 'admin') {
            const adminCount = await User.countDocuments({ role: 'admin' });
            if (adminCount <= 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot delete the last admin user'
                });
            }
        }

        await user.deleteOne();

        // Delete related notifications
        await Notification.deleteMany({ recipient: req.params.id });

        res.status(200).json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all blood requests (admin view)
// @route   GET /api/admin/requests
// @access  Private (Admin)
exports.getAllRequests = async (req, res, next) => {
    try {
        const { status, urgency, bloodGroup, isEmergency, isFake, limit = 100 } = req.query;

        let query = {};

        if (status) query.status = status;
        if (urgency) query.urgency = urgency;
        if (bloodGroup) query.bloodGroup = bloodGroup;
        if (isEmergency !== undefined) query.isEmergency = isEmergency === 'true';
        if (isFake !== undefined) query.isFake = isFake === 'true';

        const requests = await BloodRequest.find(query)
            .populate('requester', 'firstName lastName phone email')
            .populate('matchedDonors.donor', 'firstName lastName phone')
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

// @desc    Get all hospitals
// @route   GET /api/admin/hospitals
// @access  Private (Admin)
exports.getAllHospitals = async (req, res, next) => {
    try {
        const hospitals = await Hospital.find()
            .sort('-createdAt');

        res.status(200).json({
            success: true,
            count: hospitals.length,
            data: hospitals
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Verify hospital
// @route   PUT /api/admin/hospitals/:id/verify
// @access  Private (Admin)
exports.verifyHospital = async (req, res, next) => {
    try {
        const hospital = await Hospital.findById(req.params.id);

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        hospital.isVerified = true;
        await hospital.save();

        res.status(200).json({
            success: true,
            message: 'Hospital verified',
            data: hospital
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all feedback
// @route   GET /api/admin/feedback
// @access  Private (Admin)
exports.getFeedback = async (req, res, next) => {
    try {
        const { category, isResolved, limit = 100 } = req.query;

        let query = {};

        if (category) query.category = category;
        if (isResolved !== undefined) query.isResolved = isResolved === 'true';

        const feedback = await Feedback.find(query)
            .populate('user', 'firstName lastName email')
            .populate('relatedRequest', 'bloodGroup urgency')
            .sort('-createdAt')
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: feedback.length,
            data: feedback
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark feedback as resolved
// @route   PUT /api/admin/feedback/:id/resolve
// @access  Private (Admin)
exports.resolveFeedback = async (req, res, next) => {
    try {
        const feedback = await Feedback.findById(req.params.id);

        if (!feedback) {
            return res.status(404).json({
                success: false,
                message: 'Feedback not found'
            });
        }

        feedback.isResolved = true;
        await feedback.save();

        res.status(200).json({
            success: true,
            message: 'Feedback marked as resolved',
            data: feedback
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get system logs
// @route   GET /api/admin/logs
// @access  Private (Admin)
exports.getSystemLogs = async (req, res, next) => {
    try {
        // TODO: Implement proper logging system (e.g., winston, morgan)
        // For now, return a placeholder

        res.status(200).json({
            success: true,
            message: 'System logs endpoint',
            data: []
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;