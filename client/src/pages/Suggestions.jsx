import { useState, useEffect } from 'react';
import api from '../utils/api';
import PostCard from '../components/PostCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, Info, RefreshCw } from 'lucide-react';

const Suggestions = () => {
    const [posts, setPosts] = useState([]);
    const [topCats, setTopCats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) setCurrentUserId(user.id);
        fetchSuggestions();
    }, []);

    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchSuggestions = async (showLoader = true) => {
        if (showLoader) setLoading(true);
        else setIsRefreshing(true);

        try {
            const { data } = await api.get('/posts/suggestions');
            setPosts(data.posts);
            setTopCats(data.topCategories);
        } catch (error) {
            console.error('Fetch suggestions error:', error);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    }

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-3xl">
                {/* Header */}
                <header className="mb-8 flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-2 mb-1 text-amber-500 font-bold tracking-wider uppercase text-xs">
                            <Sparkles size={16} />
                            Personalized For You
                        </div>
                        <h1 className="text-3xl font-bold text-white mb-3">Suggestions</h1>

                        {topCats.length > 0 && (
                            <div className="flex items-center gap-2 text-gray-500 text-sm">
                                <Info size={14} className="text-red-500" />
                                Based on your interest in <span className="text-white font-medium">{topCats.join(' & ')}</span>
                            </div>
                        )}
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.1, rotate: 180 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => fetchSuggestions(false)}
                        className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center cursor-pointer text-gray-400 hover:text-white transition-colors ${isRefreshing ? 'animate-spin' : ''}`}
                        title="Refresh Suggestions"
                    >
                        <RefreshCw size={20} />
                    </motion.button>
                </header>

                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                        <Loader2 size={32} className="text-red-500 animate-spin" />
                        <p className="text-gray-600 text-sm">Analyzing your activity...</p>
                    </div>
                ) : posts.length > 0 ? (
                    <div className="space-y-6 pb-12">
                        {posts.map(post => (
                            <div key={post.id} className="relative">
                                <div className="absolute top-3 right-3 z-10">
                                    <span className="bg-red-500/90 backdrop-blur text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-tight">
                                        {post.category.replace('_', ' ')}
                                    </span>
                                </div>
                                <PostCard
                                    post={post}
                                    currentUserId={currentUserId}
                                    onDelete={(id) => setPosts(posts.filter(p => p.id !== id))}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 glass-panel rounded-2xl">
                        <Sparkles size={40} className="mx-auto text-gray-700 mb-3" />
                        <h3 className="text-lg font-semibold text-gray-400">All caught up!</h3>
                        <p className="text-gray-600 text-sm mt-1">You've seen everything in your favorite categories.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Suggestions;
