import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Share2, MapPin, Trash2, MoreHorizontal, X, UserPlus, UserMinus, Send, Clock } from 'lucide-react';
import GlassCard from './GlassCard';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { formatRelativeTime } from '../utils/dateFormatter';

const PostCard = ({ post, currentUserId, onDelete }) => {
    const { id, caption, mediaUrl, mediaType, user, location, _count, createdAt, isLiked: initialIsLiked, isSaved: initialIsSaved, isFollowing: initialIsFollowing } = post;
    const [likes, setLikes] = useState(_count.likes || 0);
    const [isLiked, setIsLiked] = useState(initialIsLiked ?? false);
    const [isSaved, setIsSaved] = useState(initialIsSaved ?? false);
    const [isFollowing, setIsFollowing] = useState(initialIsFollowing ?? false);
    const [showMenu, setShowMenu] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [showProfilePic, setShowProfilePic] = useState(false);
    const [replyTo, setReplyTo] = useState(null); // { id, username } for replying

    const isOwner = currentUserId && user.id === currentUserId;

    useEffect(() => {
        // Only fetch if they aren't provided (e.g. from an endpoint that doesn't support injection yet)
        if (currentUserId && user.id !== currentUserId && initialIsFollowing === undefined) {
            checkFollowStatus();
        }
        if (initialIsLiked === undefined) {
            checkLikeStatus();
        }
        if (initialIsSaved === undefined) {
            checkSaveStatus();
        }
    }, [currentUserId, id]);

    useEffect(() => {
        if (showComments) {
            fetchComments();
        }
    }, [showComments]);

    const checkFollowStatus = async () => {
        try {
            const response = await api.get(`/users/${user.id}/follow-status`);
            setIsFollowing(response.data.isFollowing);
        } catch (error) {
            console.error('Check follow error:', error);
        }
    };

    const checkLikeStatus = async () => {
        try {
            const response = await api.get(`/engage/${id}/like-status`);
            setIsLiked(response.data.isLiked);
        } catch (error) {
            // Silence silent check
        }
    };

    const checkSaveStatus = async () => {
        try {
            const response = await api.get(`/engage/${id}/save-status`);
            setIsSaved(response.data.isSaved);
        } catch (error) {
            // console.error('Check save error:', error);
        }
    };

    const fetchComments = async () => {
        try {
            const response = await api.get(`/engage/${id}/comments`);
            setComments(response.data);
        } catch (error) {
            console.error('Fetch comments error:', error);
        }
    };

    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        if (!currentUserId) return toast.error('Please login to comment');

        setIsSubmittingComment(true);
        try {
            const payload = {
                content: newComment,
                parentId: replyTo ? replyTo.id : null
            };
            const response = await api.post(`/engage/${id}/comments`, payload);

            if (replyTo) {
                // If it's a reply, we need to update the parent comment's replies list
                setComments(prev => prev.map(c => {
                    if (c.id === replyTo.id) {
                        return {
                            ...c,
                            replies: [...(c.replies || []), response.data]
                        };
                    }
                    return c;
                }));
            } else {
                setComments([response.data, ...comments]);
            }

            setNewComment('');
            setReplyTo(null);
            toast.success('Comment posted!');
        } catch (error) {
            console.error('Comment error:', error);
            toast.error('Failed to post comment');
        } finally {
            setIsSubmittingComment(false);
        }
    };

    const handleDeleteComment = async (commentId) => {
        try {
            await api.delete(`/engage/comments/${commentId}`);

            // Update UI: either it's a top level or a nested reply
            setComments(prev => {
                // Check top level
                const filteredTop = prev.filter(c => c.id !== commentId);
                if (filteredTop.length !== prev.length) return filteredTop;

                // Check nested
                return prev.map(c => ({
                    ...c,
                    replies: c.replies ? c.replies.filter(r => r.id !== commentId) : []
                }));
            });

            toast.success('Comment deleted');
        } catch (error) {
            console.error('Delete comment error:', error);
            toast.error('Failed to delete comment');
        }
    };

    const handleFollowToggle = async () => {
        if (!currentUserId) return toast.error('Login to follow users');
        setFollowLoading(true);
        try {
            const endpoint = isFollowing ? 'unfollow' : 'follow';
            await api.post(`/users/${user.id}/${endpoint}`);
            setIsFollowing(!isFollowing);
            toast.success(isFollowing ? `Unfollowed ${user.username}` : `Following ${user.username}`);
        } catch (error) {
            console.error('Follow error:', error);
            toast.error('Failed to update follow status');
        } finally {
            setFollowLoading(false);
        }
    };

    const handleLike = async () => {
        try {
            if (!currentUserId) return toast.error('Login to like posts');
            const response = await api.post(`/engage/${id}/like`);
            setIsLiked(response.data.liked);
            setLikes(prev => response.data.liked ? prev + 1 : prev - 1);
            if (response.data.liked) toast.success('Post liked!');
        } catch (error) {
            console.error('Like error:', error);
        }
    };

    const handleSave = async () => {
        try {
            if (!currentUserId) return toast.error('Login to save posts');
            const response = await api.post(`/engage/${id}/save`);
            setIsSaved(response.data.saved);
            toast.success(response.data.saved ? 'Added to saved' : 'Removed from saved');
        } catch (error) {
            console.error('Save error:', error);
        }
    };

    const handleShare = () => {
        navigator.clipboard.writeText(`${window.location.origin}/post/${id}`);
        toast.success('Link copied to clipboard!');
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this post?')) return;

        setIsDeleting(true);
        try {
            await api.delete(`/posts/${id}`);
            if (onDelete) onDelete(id);
            toast.success('Post deleted');
        } catch (error) {
            console.error('Delete error:', error);
            toast.error('Failed to delete post');
        } finally {
            setIsDeleting(false);
            setShowMenu(false);
        }
    };

    return (
        <>
            <GlassCard className="overflow-hidden p-0 group relative">

                {/* Header */}
                <div className="p-4 flex items-center justify-between border-b border-white/5 bg-white/5">
                    <div className="flex items-center space-x-3">
                        <motion.div
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setShowProfilePic(true)}
                            className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-amber-500 p-0.5 cursor-pointer"
                        >
                            {user.profilePicture ? (
                                <img
                                    src={user.profilePicture}
                                    alt={user.username}
                                    className="w-full h-full rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center font-bold text-white text-sm">
                                    {user.username[0].toUpperCase()}
                                </div>
                            )}
                        </motion.div>
                        <div>
                            <div className="flex items-center gap-2">
                                <Link to={`/profile/${user.id}`} className="font-semibold text-white hover:text-red-400 transition-colors">
                                    {user.username}
                                </Link>
                                {currentUserId && user.id !== currentUserId && (
                                    <button
                                        onClick={handleFollowToggle}
                                        disabled={followLoading}
                                        className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all flex items-center gap-1 ${isFollowing
                                            ? 'bg-white/10 text-white hover:bg-white/20'
                                            : 'bg-gradient-to-r from-red-500 to-amber-500 text-white hover:opacity-90 shadow-md shadow-red-500/20'
                                            }`}
                                    >
                                        {isFollowing ? <UserMinus size={12} /> : <UserPlus size={12} />}
                                        {followLoading ? '...' : isFollowing ? 'Unfollow' : 'Follow'}
                                    </button>
                                )}
                            </div>
                            {location && (
                                <p className="text-xs text-gray-400 flex items-center gap-1">
                                    <MapPin size={12} /> {location}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Menu Button */}
                    <div className="relative">
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={() => setShowMenu(!showMenu)}
                            className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
                        >
                            <MoreHorizontal size={20} />
                        </motion.button>

                        {/* Dropdown Menu */}
                        <AnimatePresence>
                            {showMenu && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9, y: -10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: -10 }}
                                    className="absolute right-0 top-full mt-2 w-48 glass-panel p-2 z-50 shadow-2xl"
                                >
                                    {isOwner && (
                                        <button
                                            onClick={handleDelete}
                                            disabled={isDeleting}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/20 rounded-xl transition-colors"
                                        >
                                            <Trash2 size={18} />
                                            <span>{isDeleting ? 'Deleting...' : 'Delete Post'}</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={() => setShowMenu(false)}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:bg-white/10 rounded-xl transition-colors"
                                    >
                                        <X size={18} />
                                        <span>Cancel</span>
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Media */}
                <div className="relative aspect-square bg-black overflow-hidden">
                    {mediaType === 'VIDEO' ? (
                        <video
                            src={mediaUrl}
                            className="w-full h-full object-cover"
                            controls
                        />
                    ) : (
                        <img
                            src={mediaUrl}
                            alt={caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                    )}
                </div>

                {/* Actions */}
                <div className="p-4">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4">
                            <motion.button
                                whileTap={{ scale: 0.8 }}
                                onClick={handleLike}
                                className={`transition-colors flex items-center gap-1 ${isLiked ? 'text-red-500' : 'hover:text-red-500 text-gray-400'}`}
                            >
                                <Heart size={24} fill={isLiked ? 'currentColor' : 'none'} />
                            </motion.button>
                            <motion.button
                                whileTap={{ scale: 0.8 }}
                                onClick={() => setShowComments(!showComments)}
                                className={`transition-colors ${showComments ? 'text-blue-400' : 'hover:text-blue-400 text-gray-400'}`}
                            >
                                <MessageCircle size={24} />
                            </motion.button>
                            <motion.button
                                whileTap={{ scale: 0.8 }}
                                onClick={handleShare}
                                className="hover:text-amber-500 text-gray-400 transition-colors"
                            >
                                <Share2 size={24} />
                            </motion.button>
                        </div>
                        <motion.button
                            whileTap={{ scale: 0.8 }}
                            onClick={handleSave}
                            className={`transition-colors ${isSaved ? 'text-white' : 'hover:text-white text-gray-400'}`}
                        >
                            <Bookmark size={24} fill={isSaved ? 'white' : 'none'} />
                        </motion.button>
                    </div>

                    {/* Stats */}
                    <div className="space-y-1 mb-3">
                        <p className="font-bold text-sm text-white">
                            {likes} likes
                        </p>
                        <div className="text-sm">
                            <span className="font-bold mr-2 text-white">{user.username}</span>
                            <span className="text-gray-300">{caption}</span>
                        </div>
                    </div>

                    {/* Comments Section */}
                    {showComments && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="mt-4 pt-4 border-t border-white/5 space-y-4"
                        >
                            {/* Comment Form */}
                            <div className="space-y-2">
                                {replyTo && (
                                    <div className="flex items-center justify-between bg-white/5 px-3 py-1 rounded-lg text-[10px]">
                                        <p className="text-gray-400">Replying to <span className="text-amber-500">@{replyTo.username}</span></p>
                                        <button onClick={() => setReplyTo(null)} className="text-gray-500 hover:text-white">
                                            <X size={12} />
                                        </button>
                                    </div>
                                )}
                                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder={replyTo ? `Reply to @${replyTo.username}...` : "Add a comment..."}
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        className="flex-1 glass-input py-2 text-sm"
                                    />
                                    <motion.button
                                        whileTap={{ scale: 0.9 }}
                                        disabled={isSubmittingComment || !newComment.trim()}
                                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        <Send size={18} />
                                    </motion.button>
                                </form>
                            </div>

                            {/* Comment List */}
                            <div className="max-h-64 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
                                {comments.length > 0 ? (
                                    comments.map((c) => (
                                        <div key={c.id} className="space-y-3">
                                            <div className="group flex flex-col gap-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex gap-2 text-sm">
                                                        <span className="font-bold text-white shrink-0">{c.user.username}</span>
                                                        <span className="text-gray-300 break-words">{c.content || c.text}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            onClick={() => setReplyTo({ id: c.id, username: c.user.username })}
                                                            className="text-[10px] text-gray-400 hover:text-amber-500 uppercase font-black tracking-widest transition-colors"
                                                        >
                                                            Reply
                                                        </button>
                                                        {(currentUserId === c.user.id || isOwner) && (
                                                            <button
                                                                onClick={() => handleDeleteComment(c.id)}
                                                                className="text-gray-500 hover:text-red-500 transition-colors p-1"
                                                                title="Delete comment"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Replies List */}
                                                {c.replies && c.replies.length > 0 && (
                                                    <div className="ml-6 pl-4 border-l-2 border-white/5 space-y-3 mt-2">
                                                        {c.replies.map((reply) => (
                                                            <div key={reply.id} className="flex items-start justify-between gap-2 group/reply">
                                                                <div className="flex gap-2 text-xs">
                                                                    <span className="font-bold text-white shrink-0">{reply.user.username}</span>
                                                                    <span className="text-gray-400 break-words">{reply.content || reply.text}</span>
                                                                </div>
                                                                {(currentUserId === reply.user.id || isOwner) && (
                                                                    <button
                                                                        onClick={() => handleDeleteComment(reply.id)}
                                                                        className="text-gray-600 hover:text-red-500 transition-colors"
                                                                        title="Delete reply"
                                                                    >
                                                                        <Trash2 size={10} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-center text-xs text-gray-500 py-2">No comments yet</p>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* Timestamp */}
                    <div className="flex items-center gap-1.5 mt-3">
                        <Clock size={12} className="text-gray-600" />
                        <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                            {formatRelativeTime(createdAt)}
                        </p>
                    </div>
                </div>
            </GlassCard>

            {/* Profile Picture Modal - Rendered outside component tree */}
            {
                createPortal(
                    <AnimatePresence>
                        {showProfilePic && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setShowProfilePic(false)}
                                className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-8"
                            >
                                <motion.div
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    transition={{ type: 'spring', damping: 20 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="relative max-w-md w-full"
                                >
                                    <div className="w-64 h-64 mx-auto rounded-full bg-gradient-to-br from-red-500 to-amber-500 p-1 shadow-2xl shadow-red-500/30">
                                        {user.profilePicture ? (
                                            <img
                                                src={user.profilePicture}
                                                alt={user.username}
                                                className="w-full h-full rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-6xl font-black text-white">
                                                {user.username[0].toUpperCase()}
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-center text-white font-bold text-xl mt-6">{user.username}</p>
                                    <button
                                        onClick={() => setShowProfilePic(false)}
                                        className="absolute -top-4 -right-4 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )
            }
        </>
    );
};

export default PostCard;
