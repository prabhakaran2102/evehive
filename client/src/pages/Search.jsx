import { useState, useEffect } from 'react';
import api from '../utils/api';
import { motion } from 'framer-motion';
import { Search as SearchIcon, User, Hash, Heart, Clock, X } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { Link } from 'react-router-dom';
import { formatRelativeTime } from '../utils/dateFormatter';

const Search = () => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState({ users: [], posts: [] });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!query.trim()) {
            setResults({ users: [], posts: [] });
            setError(null);
            return;
        }

        const delayDebounceFn = setTimeout(() => {
            performSearch();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [query]);

    const performSearch = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
            setResults({
                users: data.users || [],
                posts: data.posts || []
            });
        } catch (error) {
            console.error('Search error:', error);
            setError('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-4xl">
                <div className="mb-12">
                    <h1 className="text-4xl font-bold text-white mb-8">Search</h1>

                    <div className="relative group">
                        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-red-500 transition-colors" size={24} />
                        <input
                            type="text"
                            placeholder="Search users, events or hashtags..."
                            className="w-full glass-input pl-14 pr-12 py-4 text-xl"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            autoFocus
                        />
                        {query && (
                            <button
                                onClick={() => setQuery('')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                                <X size={24} />
                            </button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <div className="spinner w-12 h-12"></div>
                        <p className="text-gray-400 animate-pulse">Finding the best matches...</p>
                    </div>
                ) : error ? (
                    <div className="text-center py-20 bg-red-500/5 rounded-2xl border border-red-500/20">
                        <p className="text-red-400">{error}</p>
                        <button onClick={performSearch} className="mt-4 text-sm text-white underline hover:text-red-400">Try again</button>
                    </div>
                ) : (
                    <div className="space-y-12">
                        {query && (
                            <>
                                {results.users.length === 0 && results.posts.length === 0 ? (
                                    <div className="text-center py-20 opacity-50">
                                        <p className="text-gray-400 text-xl">No results found for "{query}"</p>
                                    </div>
                                ) : (
                                    <>
                                        {results.users.length > 0 && (
                                            <section className="animate-fade-in-up">
                                                <h2 className="text-sm font-black text-gray-500 mb-6 flex items-center gap-2 uppercase tracking-[0.2em]">
                                                    <User size={16} className="text-red-500" /> Users
                                                </h2>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {results.users.map(user => (
                                                        <Link key={user.id} to={`/profile/${user.id}`} className="flex items-center gap-4 glass-panel p-4 rounded-2xl cursor-pointer hover:bg-white/5 transition-all group/user">
                                                            <div className="w-14 h-14 rounded-full bg-slate-800 overflow-hidden shrink-0 border-2 border-transparent group-hover/user:border-red-500/50 transition-all">
                                                                {user.profilePicture ? (
                                                                    <img src={user.profilePicture} alt={user.username} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <div className="w-full h-full flex items-center justify-center text-white font-bold bg-gradient-to-br from-red-500 to-amber-500 text-xl">{user.username[0]}</div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <h3 className="text-white font-bold truncate">{user.username}</h3>
                                                                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-widest">{user._count?.followers || 0} followers</p>
                                                                {user.bio && <p className="text-gray-400 text-xs truncate mt-1">{user.bio}</p>}
                                                            </div>
                                                        </Link>
                                                    ))}
                                                </div>
                                            </section>
                                        )}

                                        {results.posts.length > 0 && (
                                            <section className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                                                <h2 className="text-sm font-black text-gray-500 mb-6 flex items-center gap-2 uppercase tracking-[0.2em]">
                                                    <Hash size={16} className="text-amber-500" /> Posts
                                                </h2>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                                                    {results.posts.map(post => (
                                                        <Link key={post.id} to={`/profile/${post.user.id}`} className="aspect-square bg-slate-800 rounded-2xl overflow-hidden cursor-pointer relative group/post shadow-lg">
                                                            {post.mediaType === 'VIDEO' ? (
                                                                <video src={post.mediaUrl} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <img src={post.mediaUrl} alt="Post" className="w-full h-full object-cover transition-transform duration-500 group-hover/post:scale-110" />
                                                            )}
                                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/post:opacity-100 transition-all duration-300 flex flex-col items-center justify-center text-white font-bold gap-3 backdrop-blur-[2px]">
                                                                <span className="flex items-center gap-2 text-2xl font-black italic">
                                                                    <Heart size={28} fill="#ef4444" className="text-red-500" /> {post._count.likes}
                                                                </span>
                                                                <span className="flex items-center gap-1.5 text-[10px] text-gray-200 font-bold uppercase tracking-widest bg-white/10 px-4 py-2 rounded-full backdrop-blur-md border border-white/20">
                                                                    <Clock size={12} className="text-amber-500" />
                                                                    {formatRelativeTime(post.createdAt)}
                                                                </span>
                                                                <span className="text-[10px] text-white/60">@{post.user.username}</span>
                                                            </div>
                                                        </Link>
                                                    ))}
                                                </div>
                                            </section>
                                        )}
                                    </>
                                )}
                            </>
                        )}

                        {!query && (
                            <div className="text-center py-20 animate-fade-in">
                                <div className="relative inline-block mb-6">
                                    <SearchIcon size={100} className="text-gray-800" />
                                    <motion.div
                                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                                        transition={{ duration: 3, repeat: Infinity }}
                                        className="absolute inset-0 bg-red-500/20 blur-3xl rounded-full"
                                    />
                                </div>
                                <p className="text-gray-400 text-xl font-medium">Search for your favorite events and people</p>
                                <p className="text-gray-600 text-sm mt-2">Try searching for a username or a hashtag like #music</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Search;
