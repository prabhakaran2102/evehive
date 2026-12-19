const prisma = require('../lib/prisma');

const createPost = async (req, res) => {
    const { userId } = req.user;
    const { caption, mediaUrl, mediaType, category, location, hashtags } = req.body;

    console.log('Creating post for user:', userId);
    console.log('Body keys:', Object.keys(req.body));

    try {
        const post = await prisma.post.create({
            data: {
                caption,
                mediaUrl,
                mediaType,
                category,
                location,
                userId,
                hashtags: {
                    connectOrCreate: hashtags?.map(tag => ({
                        where: { tag },
                        create: { tag }
                    })) || []
                }
            }
        });

        res.status(201).json(post);
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getAllPosts = async (req, res) => {
    const limit = parseInt(req.query.limit) || 20;
    const currentUserId = req.user?.userId;

    try {
        const posts = await prisma.post.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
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
        });

        // Bulk status resolution
        let userLikes = new Set();
        let userSaves = new Set();
        let userFollowing = new Set();

        if (currentUserId) {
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

            userLikes = new Set(likes.map(l => l.postId));
            userSaves = new Set(saves.map(s => s.postId));
            userFollowing = new Set(follows.map(f => f.followingId));
        }

        const postsWithStatus = posts.map(post => ({
            ...post,
            isLiked: userLikes.has(post.id),
            isSaved: userSaves.has(post.id),
            isFollowing: userFollowing.has(post.user.id)
        }));

        // Simple Fisher-Yates shuffle
        const shuffled = [...postsWithStatus];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        res.json(shuffled);
    } catch (error) {
        console.error('Get all posts error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getPostById = async (req, res) => {
    const { id } = req.params;

    try {
        const post = await prisma.post.findUnique({
            where: { id: parseInt(id) },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        profilePicture: true
                    }
                },
                comments: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true
                            }
                        }
                    }
                },
                _count: {
                    select: {
                        likes: true,
                        comments: true
                    }
                }
            }
        });

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        res.json(post);
    } catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const deletePost = async (req, res) => {
    const { id } = req.params;
    const { userId } = req.user;

    try {
        const post = await prisma.post.findUnique({
            where: { id: parseInt(id) }
        });

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        if (post.userId !== userId) {
            return res.status(403).json({ message: 'Not authorized to delete this post' });
        }

        // Delete related records first (since we don't have Cascade in DB)
        await prisma.$transaction([
            prisma.like.deleteMany({ where: { postId: parseInt(id) } }),
            prisma.comment.deleteMany({ where: { postId: parseInt(id) } }),
            prisma.savedPost.deleteMany({ where: { postId: parseInt(id) } }),
            prisma.post.delete({ where: { id: parseInt(id) } })
        ]);

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getSuggestions = async (req, res) => {
    const { userId } = req.user;

    try {
        // 1. Build User Interest Profile (Categories only, strictly from likes/saves)
        const [userLikes, userSaves] = await Promise.all([
            prisma.like.findMany({
                where: { userId },
                include: { post: true },
                take: 100
            }),
            prisma.savedPost.findMany({
                where: { userId },
                include: { post: true },
                take: 50
            })
        ]);

        const interactions = [...userLikes, ...userSaves];
        const categoryWeights = {};
        const interactedPostIds = new Set(interactions.map(i => i.postId));

        interactions.forEach(inter => {
            const post = inter.post;
            if (!post) return;
            // Strong signal from likes
            const weight = inter.postId ? 2 : 1;
            categoryWeights[post.category] = (categoryWeights[post.category] || 0) + weight;
        });

        const maxWeight = Math.max(...Object.values(categoryWeights), 1);

        // 2. Candidate Generation (Huge pool for discovery)
        const candidates = await prisma.post.findMany({
            where: {
                userId: { not: userId },
                id: { notIn: Array.from(interactedPostIds) }
            },
            include: {
                user: { select: { id: true, username: true, profilePicture: true } },
                _count: { select: { likes: true, comments: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: 400
        });

        if (candidates.length === 0) {
            return res.json({ posts: [], topCategories: [], algorithm: 'affinity-v2-empty' });
        }

        // 3. User-Centric Scoring Algorithm
        const now = new Date();
        const scoredPosts = candidates.map(post => {
            let score = 0;

            // Signal 1: Category Affinity (The dominant factor)
            // If user liked LOCAL_FESTIVAL, affinity will be 1 (max)
            const affinity = (categoryWeights[post.category] || 0) / maxWeight;
            score += affinity * 60; // Massively dominant weight

            // Signal 2: Recency (Gentlest decay - favor interest over age)
            const hoursOld = (now - new Date(post.createdAt)) / (1000 * 60 * 60);
            const recencyFactor = 1 / (1 + hoursOld * 0.012);
            score += recencyFactor * 8;

            // Signal 3: Popularity 
            const engagement = post._count.likes + (post._count.comments * 2);
            score += Math.min(engagement * 0.5, 12);

            // Signal 4: Discovery Noise
            score += Math.random() * 4;

            return { ...post, mlScore: score };
        });

        // Sort by final ML score and take up to 40 posts (more events)
        const rankedPosts = scoredPosts
            .sort((a, b) => b.mlScore - a.mlScore)
            .slice(0, 40);

        // 4. Inject Interaction Statuses (Bulk)
        const [likes, saves, follows] = await Promise.all([
            prisma.like.findMany({
                where: { userId, postId: { in: rankedPosts.map(p => p.id) } },
                select: { postId: true }
            }),
            prisma.savedPost.findMany({
                where: { userId, postId: { in: rankedPosts.map(p => p.id) } },
                select: { postId: true }
            }),
            prisma.follows.findMany({
                where: { followerId: userId, followingId: { in: rankedPosts.map(p => p.user.id) } },
                select: { followingId: true }
            })
        ]);

        const statusLikes = new Set(likes.map(l => l.postId));
        const statusSaves = new Set(saves.map(s => s.postId));
        const statusFollows = new Set(follows.map(f => f.followingId));

        const finalFeed = rankedPosts.map(post => ({
            ...post,
            isLiked: statusLikes.has(post.id),
            isSaved: statusSaves.has(post.id),
            isFollowing: statusFollows.has(post.user.id)
        }));

        res.json({
            posts: finalFeed,
            topCategories: Object.entries(categoryWeights).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]),
            algorithm: 'content-based-affinity-v2'
        });
    } catch (error) {
        console.error('ML Suggestions error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    createPost,
    getAllPosts,
    getPostById,
    deletePost,
    getSuggestions
};
