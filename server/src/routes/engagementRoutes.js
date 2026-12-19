const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { toggleLike, addComment, getComments, deleteComment, toggleSave, getSavedPosts, checkSaveStatus, checkLikeStatus } = require('../controllers/engagementController');

const router = express.Router();

router.post('/:postId/like', authMiddleware, toggleLike);
router.get('/:postId/like-status', authMiddleware, checkLikeStatus);
router.post('/:postId/save', authMiddleware, toggleSave);
router.get('/saved', authMiddleware, getSavedPosts);
router.get('/:postId/save-status', authMiddleware, checkSaveStatus);
router.post('/:postId/comments', authMiddleware, addComment);
router.get('/:postId/comments', getComments);
router.delete('/comments/:commentId', authMiddleware, deleteComment);

module.exports = router;
