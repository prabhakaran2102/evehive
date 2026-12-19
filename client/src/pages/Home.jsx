import { useState, useEffect } from 'react';
import api from '../utils/api';
import PostCard from '../components/PostCard';
import NotificationsPopup from '../components/NotificationsPopup';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageOff, Bell, RefreshCw, Loader2 } from 'lucide-react';

const Home = () => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchPosts = async (showLoader = true) => {
        if (showLoader) setLoading(true);
        else setIsRefreshing(true);

        try {
            const response = await api.get('/posts');
            setPosts(response.data);
        } catch (error) {
            console.error('Error fetching posts:', error);
            setPosts([]);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    const fetchUnread = async () => {
        try {
            const response = await api.get(`/users/me/notifications?t=${Date.now()}`);
            setUnreadCount(response.data.filter(n => !n.isRead).length);
        } catch (e) {
            // Interceptor handles globally if needed
        }
    };

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) setCurrentUserId(user.id);

        fetchPosts();
        fetchUnread();
        const interval = setInterval(fetchUnread, 15000);
        return () => clearInterval(interval);
    }, []);

    const handleDeletePost = (postId) => {
        setPosts(posts.filter(p => p.id !== postId));
    };

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-3xl">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h2 className="text-3xl font-bold text-white mb-1">Welcome Back</h2>
                        <p className="text-gray-500 text-sm">Discover what's happening around you.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <motion.button
                            whileHover={{ scale: 1.1, rotate: 180 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => fetchPosts(false)}
                            className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center cursor-pointer text-gray-400 hover:text-white transition-colors ${isRefreshing ? 'animate-spin' : ''}`}
                            title="Refresh Feed"
                        >
                            <RefreshCw size={20} />
                        </motion.button>

                        <div className="relative">
                            <motion.div
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => {
                                    setIsNotifOpen(true);
                                    setUnreadCount(0);
                                }}
                                className="w-11 h-11 rounded-full glass-panel flex items-center justify-center cursor-pointer text-white relative"
                            >
                                <Bell size={22} className={unreadCount > 0 ? 'text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)]' : ''} />
                                {unreadCount > 0 && (
                                    <span className="notification-dot w-3 h-3 -top-0.5 -right-0.5 z-50" />
                                )}
                            </motion.div>

                            <NotificationsPopup
                                isOpen={isNotifOpen}
                                onClose={() => setIsNotifOpen(false)}
                            />
                        </div>
                    </div>
                </header>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                        <Loader2 size={32} className="text-red-500 animate-spin" />
                        <p className="text-gray-500 text-sm">Fetching new feed...</p>
                    </div>
                ) : posts.length > 0 ? (
                    <motion.div
                        layout
                        initial={false}
                        className="space-y-6 pb-12"
                    >
                        <AnimatePresence mode="popLayout">
                            {posts.map((post) => (
                                <motion.div
                                    key={post.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.98 }}
                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                >
                                    <PostCard post={post} currentUserId={currentUserId} onDelete={handleDeletePost} />
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </motion.div>
                ) : (
                    <div className="text-center py-20 glass-panel rounded-2xl">
                        <ImageOff size={48} className="mx-auto mb-4 text-gray-600" />
                        <h3 className="text-lg text-white font-semibold mb-2">No Events Yet</h3>
                        <p className="text-gray-500 text-sm">Be the first to post an event!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Home;
