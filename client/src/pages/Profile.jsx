import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid, Bookmark, Settings, ImageOff, UserPlus, UserMinus, LogOut, AlertCircle, RefreshCw } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
import PostCard from '../components/PostCard';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Profile = () => {
    const { userId: routeUserId } = useParams();
    const navigate = useNavigate();

    // Auth State
    const [currentUserId, setCurrentUserId] = useState(null);

    // Data State
    const [profileUser, setProfileUser] = useState(null);
    const [posts, setPosts] = useState([]);
    const [isFollowing, setIsFollowing] = useState(false);

    // UI State
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('posts');
    const [followLoading, setFollowLoading] = useState(false);
    const [showConnectionsModal, setShowConnectionsModal] = useState(false);
    const [connectionsType, setConnectionsType] = useState('followers'); // 'followers' or 'following'
    const [connectionsList, setConnectionsList] = useState([]);
    const [connectionsLoading, setConnectionsLoading] = useState(false);

    // Initial Auth Load
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser && storedUser !== "undefined") {
            try {
                const userObj = JSON.parse(storedUser);
                setCurrentUserId(userObj.id);
            } catch (e) {
                console.error("User storage parse error", e);
            }
        }
    }, []);

    // Removed showToast as we use global toast from react-hot-toast

    const fetchProfileData = useCallback(async () => {
        // 1. Determine Target ID
        let targetId = null;
        if (routeUserId && routeUserId !== "undefined") {
            targetId = routeUserId;
        } else {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    targetId = payload.userId;
                } catch (e) {
                    console.error("Token decode error", e);
                    navigate('/login');
                    return;
                }
            } else {
                navigate('/login');
                return;
            }
        }

        if (!targetId || targetId === "undefined") {
            setError("Invalid profile link.");
            setLoading(false);
            return;
        }

        // 2. Fetch Data
        setLoading(true);
        setError(null);

        try {
            console.log(`Fetching profile for: ${targetId}`);
            const profileRes = await api.get(`/users/${targetId}/profile`);

            setProfileUser(profileRes.data);
            setPosts(profileRes.data.posts || []);
            setIsFollowing(profileRes.data.isFollowing || false);
            setActiveTab('posts');
        } catch (err) {
            console.error("Profile fetch error detail:", err);
            if (err.response?.status === 404) {
                setError("User not found.");
            } else {
                setError("Could not connect to the server.");
            }
        } finally {
            setLoading(false);
        }
    }, [routeUserId, navigate]);

    // Handle Tab Changes
    useEffect(() => {
        if (!profileUser || loading) return;

        const loadContent = async () => {
            if (activeTab === 'saved') {
                try {
                    const res = await api.get('/engage/saved');
                    setPosts(res.data);
                } catch (err) {
                    toast.error("Couldn't load saved posts");
                }
            } else {
                // Restore profile posts
                setPosts(profileUser.posts || []);
            }
        };

        loadContent();
    }, [activeTab]);

    // Initial Fetch & Route Change Logic
    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData]);

    const handleFollowToggle = async () => {
        if (!currentUserId || !profileUser) return;
        setFollowLoading(true);
        try {
            const endpoint = isFollowing ? 'unfollow' : 'follow';
            await api.post(`/users/${profileUser.id}/${endpoint}`);

            setIsFollowing(!isFollowing);
            setProfileUser(prev => ({
                ...prev,
                _count: {
                    ...prev._count,
                    followers: isFollowing ? prev._count.followers - 1 : prev._count.followers + 1
                }
            }));

            toast.success(isFollowing ? `Unfollowed ${profileUser.username}` : `Following ${profileUser.username}`);
        } catch (err) {
            toast.error("Follow action failed");
        } finally {
            setFollowLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    };

    const openConnectionsModal = async (type) => {
        setConnectionsType(type);
        setShowConnectionsModal(true);
        setConnectionsLoading(true);
        try {
            const profileId = profileUser.id;
            console.log(`Fetching ${type} for user ID:`, profileId);
            const endpoint = type === 'followers'
                ? `/users/${profileId}/followers`
                : `/users/${profileId}/following`;
            const response = await api.get(endpoint);
            console.log(`${type} response:`, response.data);
            setConnectionsList(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            console.error(`Error fetching ${type}:`, error);
            setConnectionsList([]);
        } finally {
            setConnectionsLoading(false);
        }
    };

    // Edit Profile State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editForm, setEditForm] = useState({ username: '', bio: '', profilePicture: '' });
    const [isUpdating, setIsUpdating] = useState(false);

    const handleOpenEdit = () => {
        setEditForm({
            username: profileUser.username,
            bio: profileUser.bio || '',
            profilePicture: profileUser.profilePicture || ''
        });
        setIsEditModalOpen(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setEditForm(prev => ({ ...prev, profilePicture: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setIsUpdating(true);
        try {
            const response = await api.put('/users/profile', editForm);

            setProfileUser(prev => ({
                ...prev,
                username: response.data.username,
                bio: response.data.bio,
                profilePicture: response.data.profilePicture
            }));

            // Update local storage if it's the current user
            const storedUser = JSON.parse(localStorage.getItem('user'));
            localStorage.setItem('user', JSON.stringify({ ...storedUser, username: response.data.username }));

            setIsEditModalOpen(false);
            toast.success('Profile updated successfully!');
        } catch (error) {
            console.error('Update error:', error);
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setIsUpdating(false);
        }
    };

    // Render Helpers
    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full"
                />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4">
                <div className="glass-panel p-10 rounded-3xl border border-white/10 max-w-sm w-full">
                    <AlertCircle size={60} className="text-red-500 mx-auto mb-6" />
                    <h2 className="text-2xl font-bold text-white mb-4">{error}</h2>
                    <button
                        onClick={() => navigate('/')}
                        className="bg-red-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-red-600 transition-all mb-4 w-full"
                    >
                        Back to Feed
                    </button>
                    <button
                        onClick={handleLogout}
                        className="text-gray-400 hover:text-white text-sm"
                    >
                        Sign out of this account
                    </button>
                </div>
            </div>
        );
    }

    const isOwnProfile = profileUser?.id === currentUserId;

    return (
        <div className="py-4 md:py-8 flex justify-center">
            <div className="w-full max-w-4xl px-4 md:px-0">
                {/* Profile Header */}
                <GlassCard className="mb-8 overflow-hidden">
                    <div className="relative h-24 bg-gradient-to-r from-red-600/30 to-amber-600/30 -m-6 mb-6 border-b border-white/5" />
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative">
                        {/* Avatar */}
                        <div className="relative -mt-16 md:-mt-12">
                            <div className="w-32 h-32 rounded-3xl bg-slate-800 border-4 border-slate-900 shadow-2xl overflow-hidden flex items-center justify-center text-5xl font-bold text-white uppercase bg-gradient-to-br from-red-500 to-amber-500">
                                {profileUser?.profilePicture ? (
                                    <img src={profileUser.profilePicture} alt={profileUser.username} className="w-full h-full object-cover" />
                                ) : (
                                    profileUser?.username?.[0]
                                )}
                            </div>
                        </div>

                        {/* Info */}
                        <div className="flex-1 text-center md:text-left mt-0 md:mt-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <h1 className="text-4xl font-black text-white tracking-tight">{profileUser?.username}</h1>

                                <div className="flex items-center justify-center gap-3">
                                    {isOwnProfile ? (
                                        <>
                                            <button
                                                onClick={handleOpenEdit}
                                                className="glass-button-secondary px-6 py-2 flex items-center gap-2"
                                            >
                                                <Settings size={18} /> Edit
                                            </button>
                                            <button
                                                onClick={handleLogout}
                                                className="bg-red-500/10 text-red-400 px-6 py-2 rounded-xl border border-red-500/20 hover:bg-red-500/20 transition-all font-bold"
                                            >
                                                Logout
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={handleFollowToggle}
                                            disabled={followLoading}
                                            className={`px-8 py-2.5 rounded-xl font-black transition-all transform active:scale-95 shadow-lg ${isFollowing
                                                ? 'glass-button-secondary text-white border-white/20'
                                                : 'bg-red-500 text-white shadow-red-500/30 hover:bg-red-600'
                                                }`}
                                        >
                                            {followLoading ? '...' : isFollowing ? 'Unfollow' : 'Follow'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-center md:justify-start gap-8 mb-6">
                                <div className="text-center md:text-left">
                                    <span className="text-2xl font-bold text-white block">{profileUser?._count?.posts || 0}</span>
                                    <span className="text-gray-500 text-[10px] uppercase font-bold tracking-widest">Posts</span>
                                </div>
                                <button
                                    onClick={() => openConnectionsModal('followers')}
                                    className="text-center md:text-left hover:opacity-80 transition-opacity"
                                >
                                    <span className="text-2xl font-bold text-white block">{profileUser?._count?.followers || 0}</span>
                                    <span className="text-gray-500 text-[10px] uppercase font-bold tracking-widest">Followers</span>
                                </button>
                                <button
                                    onClick={() => openConnectionsModal('following')}
                                    className="text-center md:text-left hover:opacity-80 transition-opacity"
                                >
                                    <span className="text-2xl font-bold text-white block">{profileUser?._count?.following || 0}</span>
                                    <span className="text-gray-500 text-[10px] uppercase font-bold tracking-widest">Following</span>
                                </button>
                            </div>

                            <p className="text-gray-400 text-lg leading-relaxed max-w-lg mb-4">
                                {profileUser?.bio || "Welcome to the Hive. ✨"}
                            </p>
                        </div>
                    </div>
                </GlassCard>

                {/* Tabs */}
                <div className="flex justify-center md:justify-start gap-12 mb-8 border-b border-white/5 px-4">
                    <button
                        onClick={() => setActiveTab('posts')}
                        className={`pb-4 px-2 font-black transition-all relative ${activeTab === 'posts' ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}
                    >
                        POSTS
                        {activeTab === 'posts' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-red-500 rounded-full" />}
                    </button>
                    {isOwnProfile && (
                        <button
                            onClick={() => setActiveTab('saved')}
                            className={`pb-4 px-2 font-black transition-all relative ${activeTab === 'saved' ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}
                        >
                            SAVED
                            {activeTab === 'saved' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-red-500 rounded-full" />}
                        </button>
                    )}
                </div>

                {/* Grid */}
                <AnimatePresence mode="wait">
                    {posts.length > 0 ? (
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6 pb-20"
                        >
                            {posts.map(post => (
                                <PostCard
                                    key={post.id}
                                    post={post} // Now correctly handled by backend include
                                    currentUserId={currentUserId}
                                    onDelete={(id) => setPosts(posts.filter(p => p.id !== id))}
                                />
                            ))}
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="py-32 text-center glass-panel rounded-3xl border border-white/5"
                        >
                            <ImageOff size={48} className="mx-auto text-gray-700 mb-4" />
                            <h3 className="text-xl font-bold text-gray-400">Empty Hive</h3>
                            <p className="text-gray-600 text-sm mt-2">No activity to show here yet.</p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Edit Profile Modal */}
                <AnimatePresence>
                    {isEditModalOpen && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsEditModalOpen(false)}
                                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                            />
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.95, opacity: 0 }}
                                className="relative w-full max-w-md glass-panel p-6 rounded-2xl border border-white/10"
                            >
                                <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>
                                <form onSubmit={handleUpdateProfile} className="space-y-4">
                                    <div className="flex flex-col items-center mb-4">
                                        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-red-500 mb-2 bg-slate-800 flex items-center justify-center relative group">
                                            {editForm.profilePicture ? (
                                                <img src={editForm.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-3xl font-bold text-white">{editForm.username?.[0]?.toUpperCase()}</span>
                                            )}
                                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                                <span className="text-xs text-white font-bold">Change</span>
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                            />
                                        </div>
                                        <p className="text-xs text-gray-400">Tap to update photo</p>
                                    </div>

                                    <div>
                                        <label className="text-sm text-gray-400 mb-1 block">Username</label>
                                        <input
                                            type="text"
                                            value={editForm.username}
                                            onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                                            className="w-full glass-input px-4 py-3 rounded-xl"
                                            placeholder="Username"
                                            minLength={3}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-400 mb-1 block">Bio</label>
                                        <textarea
                                            value={editForm.bio}
                                            onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                                            className="w-full glass-input px-4 py-3 rounded-xl min-h-[100px] resize-none"
                                            placeholder="Tell us about yourself..."
                                            maxLength={150}
                                        />
                                        <p className="text-right text-xs text-gray-500 mt-1">{editForm.bio.length}/150</p>
                                    </div>
                                    <div className="flex justify-end gap-3 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setIsEditModalOpen(false)}
                                            className="px-6 py-2 rounded-xl text-gray-400 hover:text-white transition-colors font-semibold"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={isUpdating}
                                            className="bg-red-500 hover:bg-red-600 text-white px-8 py-2 rounded-xl font-bold transition-all shadow-lg shadow-red-500/20 disabled:opacity-50"
                                        >
                                            {isUpdating ? 'Saving...' : 'Save Changes'}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                {/* Followers/Following Modal */}
                <AnimatePresence>
                    {showConnectionsModal && (
                        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="glass-panel w-full max-w-md rounded-2xl overflow-hidden"
                            >
                                {/* Modal Header */}
                                <div className="flex items-center justify-between p-4 border-b border-white/10">
                                    <h3 className="text-lg font-bold text-white capitalize">{connectionsType}</h3>
                                    <button
                                        onClick={() => setShowConnectionsModal(false)}
                                        className="text-gray-400 hover:text-white p-1"
                                    >
                                        ✕
                                    </button>
                                </div>

                                {/* Modal Content */}
                                <div className="max-h-96 overflow-y-auto">
                                    {connectionsLoading ? (
                                        <div className="flex justify-center py-12">
                                            <div className="spinner"></div>
                                        </div>
                                    ) : connectionsList.length > 0 ? (
                                        <div className="divide-y divide-white/5">
                                            {connectionsList.map((user) => (
                                                <div
                                                    key={user.id}
                                                    className="flex items-center gap-3 p-4 hover:bg-white/5 transition-colors cursor-pointer"
                                                    onClick={() => {
                                                        setShowConnectionsModal(false);
                                                        navigate(`/profile/${user.id}`);
                                                    }}
                                                >
                                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-amber-500 p-0.5">
                                                        {user.profilePicture ? (
                                                            <img
                                                                src={user.profilePicture}
                                                                alt={user.username}
                                                                className="w-full h-full rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-white font-bold">
                                                                {user.username?.[0]?.toUpperCase()}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-white font-semibold">{user.username}</p>
                                                        <p className="text-gray-500 text-sm truncate">{user.bio || 'No bio'}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-gray-500">
                                            <p>No {connectionsType} yet</p>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default Profile;
