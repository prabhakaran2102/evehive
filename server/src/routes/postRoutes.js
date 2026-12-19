const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const optionalAuth = require('../middleware/optionalAuth');
const { createPost, getAllPosts, getPostById, deletePost, getSuggestions } = require('../controllers/postController');

const router = express.Router();

router.post('/', authMiddleware, createPost);
router.get('/', optionalAuth, getAllPosts);
router.get('/suggestions', authMiddleware, getSuggestions);
router.get('/:id', optionalAuth, getPostById);
router.delete('/:id', authMiddleware, deletePost);

module.exports = router;
