const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const optionalAuth = require('../middleware/optionalAuth');
const {
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
    checkFollowStatus,
    getUserProfile,
    getNotifications,
    markNotificationRead,
    updateUserProfile,
    search
} = require('../controllers/userController');

const router = express.Router();

// Protected routes - require authentication
router.post('/:targetUserId/follow', authMiddleware, followUser);
router.post('/:targetUserId/unfollow', authMiddleware, unfollowUser);
router.get('/:userId/followers', getFollowers);
router.get('/:userId/following', getFollowing);
router.get('/:id/profile', optionalAuth, getUserProfile);
router.put('/profile', authMiddleware, updateUserProfile);
router.get('/search', optionalAuth, search); // Public route with optional context
router.get('/:targetUserId/follow-status', authMiddleware, checkFollowStatus);
router.get('/me/notifications', authMiddleware, getNotifications);
router.put('/me/notifications/:id/read', authMiddleware, markNotificationRead);

module.exports = router;
