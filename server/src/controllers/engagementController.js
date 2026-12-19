const prisma = require('../lib/prisma');

const toggleLike = async (req, res) => {
    const { postId } = req.params;
    const { userId } = req.user;

    try {
        const existingLike = await prisma.like.findUnique({
            where: {
                userId_postId: {
                    userId,
                    postId: parseInt(postId)
                }
            }
        });

        if (existingLike) {
            await prisma.like.delete({
                where: {
                    userId_postId: {
                        userId,
                        postId: parseInt(postId)
                    }
                }
            });
            return res.json({ message: 'Post unliked', liked: false });
        }

        const post = await prisma.post.findUnique({
            where: { id: parseInt(postId) },
            select: { userId: true }
        });

        await prisma.like.create({
            data: {
                userId,
                postId: parseInt(postId)
            }
        });

        const actor = await prisma.user.findUnique({
            where: { id: userId },
            select: { username: true }
        });

        // Create notification
        if (post && post.userId !== userId) {
            await prisma.notification.create({
                data: {
                    type: 'LIKE',
                    userId: post.userId,
                    actorId: userId,
                    postId: parseInt(postId),
                    message: `${actor.username} liked your post`
                }
            });
        }

        res.json({ message: 'Post liked', liked: true });
    } catch (error) {
        console.error('Like toggle error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const addComment = async (req, res) => {
    const { postId } = req.params;
    const { userId } = req.user;
    const { content, parentId } = req.body;

    try {
        const post = await prisma.post.findUnique({
            where: { id: parseInt(postId) },
            select: { userId: true }
        });

        const actor = await prisma.user.findUnique({
            where: { id: userId },
            select: { username: true }
        });

        const comment = await prisma.comment.create({
            data: {
                text: content,
                userId,
                postId: parseInt(postId),
                parentId: parentId ? parseInt(parentId) : null
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        profilePicture: true
                    }
                }
            }
        });

        // Create notification
        if (post && post.userId !== userId) {
            try {
                await prisma.notification.create({
                    data: {
                        type: 'COMMENT',
                        userId: post.userId,
                        actorId: userId,
                        postId: parseInt(postId),
                        message: `${actor.username} commented: ${content.substring(0, 30)}${content.length > 30 ? '...' : ''}`
                    }
                });
            } catch (notifyError) {
                console.error('Notification creation failed (Comment):', notifyError);
            }
        }

        res.status(201).json(comment);
    } catch (error) {
        console.error('Add comment error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getComments = async (req, res) => {
    const { postId } = req.params;

    try {
        // Fetch top-level comments with their replies
        const comments = await prisma.comment.findMany({
            where: {
                postId: parseInt(postId),
                parentId: null // Only top-level comments
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        profilePicture: true
                    }
                },
                replies: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true,
                                profilePicture: true
                            }
                        }
                    },
                    orderBy: { createdAt: 'asc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(comments);
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const deleteComment = async (req, res) => {
    const { commentId } = req.params;
    const { userId } = req.user;

    try {
        const comment = await prisma.comment.findUnique({
            where: { id: parseInt(commentId) },
            include: { post: { select: { userId: true } } }
        });

        if (!comment) {
            return res.status(404).json({ message: 'Comment not found' });
        }

        // Allow deletion by comment owner or post owner
        if (comment.userId !== userId && comment.post.userId !== userId) {
            return res.status(403).json({ message: 'Not authorized to delete this comment' });
        }

        // Delete all replies first
        await prisma.comment.deleteMany({
            where: { parentId: parseInt(commentId) }
        });

        // Delete the comment
        await prisma.comment.delete({
            where: { id: parseInt(commentId) }
        });

        res.json({ message: 'Comment deleted' });
    } catch (error) {
        console.error('Delete comment error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const toggleSave = async (req, res) => {
    const { postId } = req.params;
    const { userId } = req.user;

    try {
        const existingSave = await prisma.savedPost.findUnique({
            where: {
                userId_postId: {
                    userId,
                    postId: parseInt(postId)
                }
            }
        });

        if (existingSave) {
            await prisma.savedPost.delete({
                where: {
                    userId_postId: {
                        userId,
                        postId: parseInt(postId)
                    }
                }
            });
            return res.json({ message: 'Post unsaved', saved: false });
        }

        await prisma.savedPost.create({
            data: {
                userId,
                postId: parseInt(postId)
            }
        });

        res.json({ message: 'Post saved', saved: true });
    } catch (error) {
        console.error('Save toggle error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getSavedPosts = async (req, res) => {
    const { userId } = req.user;

    try {
        const savedPosts = await prisma.savedPost.findMany({
            where: { userId },
            include: {
                post: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true,
                                profilePicture: true
                            }
                        },
                        _count: {
                            select: {
                                likes: true,
                                comments: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(savedPosts.map(sp => sp.post));
    } catch (error) {
        console.error('Get saved posts error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const checkSaveStatus = async (req, res) => {
    const { postId } = req.params;
    const { userId } = req.user;

    try {
        const savedPost = await prisma.savedPost.findUnique({
            where: {
                userId_postId: {
                    userId,
                    postId: parseInt(postId)
                }
            }
        });

        res.json({ isSaved: !!savedPost });
    } catch (error) {
        console.error('Check save status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const checkLikeStatus = async (req, res) => {
    const { postId } = req.params;
    const { userId } = req.user;

    try {
        const like = await prisma.like.findUnique({
            where: {
                userId_postId: {
                    userId,
                    postId: parseInt(postId)
                }
            }
        });

        res.json({ isLiked: !!like });
    } catch (error) {
        console.error('Check like status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    toggleLike,
    addComment,
    getComments,
    deleteComment,
    toggleSave,
    getSavedPosts,
    checkSaveStatus,
    checkLikeStatus
};
