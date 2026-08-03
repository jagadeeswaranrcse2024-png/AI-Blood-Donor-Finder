// ===== NOTIFICATION ROUTES =====
// BloodFinder AI - Notification Routes

const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

// Private routes
router.get('/', protect, notificationController.getNotifications);
router.get('/unread', protect, notificationController.getUnreadCount);
router.put('/read-all', protect, notificationController.markAllAsRead);
router.put('/:id/read', protect, notificationController.markAsRead);
router.delete('/:id', protect, notificationController.deleteNotification);

// Admin routes
router.post('/send', protect, notificationController.sendNotification);
router.post('/email', protect, notificationController.sendEmailNotification);
router.post('/sms', protect, notificationController.sendSMSNotification);

module.exports = router;