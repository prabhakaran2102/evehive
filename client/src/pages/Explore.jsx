import { useState, useEffect } from 'react';
import api from '../utils/api';
import PostCard from '../components/PostCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, RefreshCw, Loader2 } from 'lucide-react';

const categories = [
    { id: 'ALL', name: 'All Events' },
    { id: 'COLLEGE_EVENT', name: '🎓 College Events' },
    { id: 'CONCERT', name: '🎵 Concerts' },
    { id: 'LOCAL_FESTIVAL', name: '🎉 Local Festivals' },
    { id: 'CONFERENCE', name: '🏛 Conferences' },
];

const Explore = () => {
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [posts, setPosts] = useState([]);
    const [allPosts, setAllPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) setCurrentUserId(user.id);
        fetchPosts();
    }, []);

    useEffect(() => {
        // Filter posts when category changes
        if (selectedCategory === 'ALL') {
            setPosts(allPosts);
        } else {
            setPosts(allPosts.filter(post => post.category === selectedCategory));
        }
    }, [selectedCategory, allPosts]);

    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleDeletePost = (postId) => {
        setAllPosts(prev => prev.filter(p => p.id !== postId));
        setPosts(prev => prev.filter(p => p.id !== postId));
    };

    const fetchPosts = async (showLoader = true) => {
        if (showLoader) setLoading(true);
        else setIsRefreshing(true);

        try {
            const response = await api.get('/posts');
            setAllPosts(response.data);
            setPosts(response.data);
        } catch (error) {
            console.error('Error fetching explore posts:', error);
            setAllPosts([]);
            setPosts([]);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-5xl">
                <header className="mb-8">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-4xl font-bold text-white">Explore Events</h1>
                        <motion.button
                            whileHover={{ scale: 1.1, rotate: 180 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => fetchPosts(false)}
                            className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center cursor-pointer text-gray-400 hover:text-white transition-colors ${isRefreshing ? 'animate-spin' : ''}`}
                            title="Refresh Explore"
                        >
                            <RefreshCw size={20} />
                        </motion.button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        {categories.map((cat) => (
                            <motion.button
                                key={cat.id}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setSelectedCategory(cat.id)}
                                className={`px-6 py-2 rounded-full font-medium transition-all ${selectedCategory === cat.id
                                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                    : 'glass-panel text-gray-400 hover:text-white'
                                    }`}
                            >
                                {cat.name}
                            </motion.button>
                        ))}
                    </div>
                </header>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                        <Loader2 size={32} className="text-red-500 animate-spin" />
                        <p className="text-gray-500 text-sm">Discovering things to do...</p>
                    </div>
                ) : posts.length > 0 ? (
                    <AnimatePresence mode="popLayout">
                        <motion.div
                            layout
                            className="grid grid-cols-1 md:grid-cols-2 gap-6"
                        >
                            {posts.map((post) => (
                                <motion.div
                                    key={post.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <PostCard
                                        post={post}
                                        currentUserId={currentUserId}
                                        onDelete={handleDeletePost}
                                    />
                                </motion.div>
                            ))}
                        </motion.div>
                    </AnimatePresence>
                ) : (
                    <div className="text-center py-20 glass-panel">
                        <Compass size={60} className="mx-auto mb-4 text-gray-600" />
                        <h3 className="text-xl text-white font-semibold mb-2">No Events Found</h3>
                        <p className="text-gray-400">
                            {selectedCategory === 'ALL'
                                ? 'No events have been posted yet. Be the first to create one!'
                                : `No ${selectedCategory.toLowerCase().replace('_', ' ')} events found.`}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Explore;
