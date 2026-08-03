// ===== NOTIFICATION CONTROLLER =====
// BloodFinder AI - Notification Controller

const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
    try {
        const { isRead, limit = 50, page = 1 } = req.query;

        let query = { recipient: req.user.id };

        if (isRead !== undefined) {
            query.isRead = isRead === 'true';
        }

        const notifications = await Notification.find(query)
            .populate('relatedRequest', 'bloodGroup urgency status')
            .sort('-createdAt')
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Notification.countDocuments(query);
        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            count: notifications.length,
            total,
            unreadCount,
            data: notifications
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread
// @access  Private
exports.getUnreadCount = async (req, res, next) => {
    try {
        const count = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            unreadCount: count
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
    try {
        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        // Check authorization
        if (notification.recipient.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this notification'
            });
        }

        notification.isRead = true;
        await notification.save();

        res.status(200).json({
            success: true,
            message: 'Notification marked as read',
            data: notification
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { recipient: req.user.id, isRead: false },
            { $set: { isRead: true } }
        );

        res.status(200).json({
            success: true,
            message: 'All notifications marked as read'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send notification (admin/system)
// @route   POST /api/notifications/send
// @access  Private (Admin)
exports.sendNotification = async (req, res, next) => {
    try {
        const { recipient, title, message, type, category, relatedRequest } = req.body;

        const notification = await Notification.create({
            recipient,
            title,
            message,
            type: type || 'push',
            category: category || 'system',
            relatedRequest
        });

        // TODO: Send actual notification via email/SMS/push/WhatsApp
        // This would integrate with nodemailer, twilio, firebase-admin

        res.status(201).json({
            success: true,
            message: 'Notification sent',
            data: notification
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
exports.deleteNotification = async (req, res, next) => {
    try {
        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        // Check authorization
        if (notification.recipient.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this notification'
            });
        }

        await notification.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Notification deleted'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send email notification
// @route   POST /api/notifications/email
// @access  Private (Admin)
exports.sendEmailNotification = async (req, res, next) => {
    try {
        const { email, subject, message } = req.body;

        // TODO: Implement email sending using nodemailer
        // const transporter = nodemailer.createTransporter({...});
        // await transporter.sendMail({...});

        res.status(200).json({
            success: true,
            message: 'Email notification queued'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send SMS notification
// @route   POST /api/notifications/sms
// @access  Private (Admin)
exports.sendSMSNotification = async (req, res, next) => {
    try {
        const { phone, message } = req.body;

        // TODO: Implement SMS sending using twilio
        // const client = twilio(accountSid, authToken);
        // await client.messages.create({...});

        res.status(200).json({
            success: true,
            message: 'SMS notification queued'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;