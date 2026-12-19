const prisma = require('../lib/prisma');

const getUserProfile = async (req, res) => {
    const { id } = req.params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user ID' });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                bio: true,
                profilePicture: true,
                _count: {
                    select: {
                        posts: true,
                        followedBy: true,
                        following: true
                    }
                },
                posts: {
                    select: {
                        id: true,
                        caption: true,
                        mediaUrl: true,
                        mediaType: true,
                        location: true,
                        category: true,
                        createdAt: true,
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
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 20
                }
            }
        });

        if (!user) return res.status(404).json({ message: 'User not found' });

        const currentUserId = req.user?.userId;
        let postsWithStatus = user.posts;

        if (currentUserId && user.posts.length > 0) {
            const [likes, saves, follows] = await Promise.all([
                prisma.like.findMany({
                    where: { userId: currentUserId, postId: { in: user.posts.map(p => p.id) } },
                    select: { postId: true }
                }),
                prisma.savedPost.findMany({
                    where: { userId: currentUserId, postId: { in: user.posts.map(p => p.id) } },
                    select: { postId: true }
                }),
                prisma.follows.findMany({
                    where: { followerId: currentUserId, followingId: user.id },
                    select: { followingId: true }
                })
            ]);

            const userLikes = new Set(likes.map(l => l.postId));
            const userSaves = new Set(saves.map(s => s.postId));
            const isViewerFollowing = follows.length > 0;

            postsWithStatus = user.posts.map(post => ({
                ...post,
                isLiked: userLikes.has(post.id),
                isSaved: userSaves.has(post.id),
                isFollowing: post.user.id === currentUserId ? null : isViewerFollowing // null if viewing own post
            }));
        }

        // Map followedBy to followers for the frontend
        const formattedUser = {
            ...user,
            posts: postsWithStatus,
            isFollowing: currentUserId ? (await prisma.follows.findUnique({
                where: { followerId_followingId: { followerId: currentUserId, followingId: user.id } }
            }) !== null) : false,
            _count: {
                ...user._count,
                followers: user._count.followedBy
            }
        };
        delete formattedUser._count.followedBy;

        res.json(formattedUser);
    } catch (error) {
        console.error('getUserProfile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const followUser = async (req, res) => {
    const { userId } = req.user; // From auth middleware
    const { targetUserId } = req.params;

    try {
        // Check if already following
        const existingFollow = await prisma.follows.findUnique({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: parseInt(targetUserId)
                }
            }
        });

        if (existingFollow) {
            return res.status(400).json({ message: 'Already following this user' });
        }

        // Create follow relationship
        await prisma.follows.create({
            data: {
                followerId: userId,
                followingId: parseInt(targetUserId)
            }
        });

        const follower = await prisma.user.findUnique({
            where: { id: userId },
            select: { username: true }
        });

        // Create notification
        if (userId !== parseInt(targetUserId)) {
            await prisma.notification.create({
                data: {
                    type: 'FOLLOW',
                    userId: parseInt(targetUserId),
                    actorId: userId,
                    message: `${follower.username} started following you`
                }
            });
        }

        res.status(200).json({ message: 'Successfully followed user' });
    } catch (error) {
        console.error('Follow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getNotifications = async (req, res) => {
    const { userId } = req.user;

    try {
        const notifications = await prisma.notification.findMany({
            where: { userId },
            include: {
                user: {
                    select: {
                        username: true,
                        profilePicture: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 20
        });

        // Fetch actor details separately or include them if actorId is a relation
        // For simplicity, we'll just include the basic notification data
        res.json(notifications);
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const markNotificationRead = async (req, res) => {
    const { id } = req.params;
    const { userId } = req.user;

    try {
        await prisma.notification.updateMany({
            where: { id: parseInt(id), userId },
            data: { isRead: true }
        });
        res.json({ message: 'Notification marked as read' });
    } catch (error) {
        console.error('Mark notification error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const unfollowUser = async (req, res) => {
    const { userId } = req.user; // From auth middleware
    const { targetUserId } = req.params;

    try {
        const follow = await prisma.follows.findUnique({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: parseInt(targetUserId)
                }
            }
        });

        if (!follow) {
            return res.status(400).json({ message: 'Not following this user' });
        }

        // Delete follow relationship
        await prisma.follows.delete({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: parseInt(targetUserId)
                }
            }
        });

        res.status(200).json({ message: 'Successfully unfollowed user' });
    } catch (error) {
        console.error('Unfollow error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getFollowers = async (req, res) => {
    const { userId } = req.params;

    try {
        const followers = await prisma.follows.findMany({
            where: { followingId: parseInt(userId) },
            take: 50,
            include: {
                follower: {
                    select: {
                        id: true,
                        username: true,
                        profilePicture: true,
                        bio: true
                    }
                }
            }
        });

        res.json(followers.map(f => f.follower));
    } catch (error) {
        console.error('Get followers error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getFollowing = async (req, res) => {
    const { userId } = req.params;

    try {
        const following = await prisma.follows.findMany({
            where: { followerId: parseInt(userId) },
            take: 50,
            include: {
                following: {
                    select: {
                        id: true,
                        username: true,
                        profilePicture: true,
                        bio: true
                    }
                }
            }
        });

        res.json(following.map(f => f.following));
    } catch (error) {
        console.error('Get following error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const checkFollowStatus = async (req, res) => {
    const { userId } = req.user;
    const { targetUserId } = req.params;

    try {
        const isFollowing = await prisma.follows.findUnique({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: parseInt(targetUserId)
                }
            }
        });

        res.json({ isFollowing: !!isFollowing });
    } catch (error) {
        console.error('Check follow status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const search = async (req, res) => {
    let { q } = req.query;
    if (!q || !q.trim()) return res.json({ users: [], posts: [] });

    q = q.trim();
    // Handle hashtag search by removing # if present for the keyword part
    const searchTerm = q.startsWith('#') ? q.substring(1) : q;

    try {
        const users = await prisma.user.findMany({
            where: {
                OR: [
                    { username: { contains: searchTerm, mode: 'insensitive' } },
                    { bio: { contains: searchTerm, mode: 'insensitive' } }
                ]
            },
            select: {
                id: true,
                username: true,
                profilePicture: true,
                bio: true,
                _count: {
                    select: { followedBy: true }
                }
            },
            take: 10
        });

        const posts = await prisma.post.findMany({
            where: {
                OR: [
                    { caption: { contains: searchTerm, mode: 'insensitive' } },
                    { caption: { contains: `#${searchTerm}`, mode: 'insensitive' } }
                ]
            },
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
            },
            orderBy: { createdAt: 'desc' },
            take: 15
        });

        // Format followers count for frontend
        const formattedUsers = users.map(u => ({
            ...u,
            _count: { followers: u._count.followedBy }
        }));

        const currentUserId = req.user?.userId;
        let postsWithStatus = posts;

        if (currentUserId && posts.length > 0) {
            const [likes, saves, follows] = await Promise.all([
                prisma.like.findMany({
                    where: { userId: currentUserId, postId: { in: posts.map(p => p.id) } },
                    select: { postId: true }
                }),
                prisma.savedPost.findMany({
                    where: { userId: currentUserId, postId: { in: posts.map(p => p.id) } },
                    select: { postId: true }
                }),
                prisma.follows.findMany({
                    where: { followerId: currentUserId, followingId: { in: posts.map(p => p.user.id) } },
                    select: { followingId: true }
                })
            ]);

            const userLikes = new Set(likes.map(l => l.postId));
            const userSaves = new Set(saves.map(s => s.postId));
            const userFollowing = new Set(follows.map(f => f.followingId));

            postsWithStatus = posts.map(post => ({
                ...post,
                isLiked: userLikes.has(post.id),
                isSaved: userSaves.has(post.id),
                isFollowing: post.user.id === currentUserId ? null : userFollowing.has(post.user.id)
            }));
        }

        res.json({ users: formattedUsers, posts: postsWithStatus });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const updateUserProfile = async (req, res) => {
    const { userId } = req.user;
    const { username, bio, profilePicture } = req.body;

    try {
        // Basic validation
        if (username && username.length < 3) {
            return res.status(400).json({ message: 'Username must be at least 3 characters long' });
        }

        // Check if username is taken (if changed)
        if (username) {
            const existingUser = await prisma.user.findUnique({
                where: { username }
            });
            if (existingUser && existingUser.id !== userId) {
                return res.status(400).json({ message: 'Username is already taken' });
            }
        }

        const dataToUpdate = {
            username: username || undefined,
            bio: bio // Allow empty string to clear bio
        };

        if (profilePicture !== undefined) {
            dataToUpdate.profilePicture = profilePicture;
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: dataToUpdate,
            select: {
                id: true,
                username: true,
                bio: true,
                profilePicture: true,
                email: true
            }
        });

        res.json(updatedUser);
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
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
};
