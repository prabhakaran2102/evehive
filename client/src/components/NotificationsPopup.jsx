import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Heart, MessageCircle, UserPlus, X } from 'lucide-react';
import api from '../utils/api';

const NotificationsPopup = ({ isOpen, onClose }) => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchNotifications();
        }
    }, [isOpen]);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const response = await api.get('/users/me/notifications');
            setNotifications(response.data);
        } catch (error) {
            // Interceptor handles
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm"
                    />

                    {/* Popup */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
                        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, x: 20, y: -20 }}
                        className="fixed top-8 right-8 z-50 w-full max-w-sm glass-panel p-0 overflow-hidden"
                    >
                        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <Bell size={20} className="text-red-500" /> Notifications
                            </h3>
                            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                                <X size={20} className="text-gray-400" />
                            </button>
                        </div>

                        <div className="max-h-[400px] overflow-y-auto">
                            {loading ? (
                                <div className="p-12 text-center">
                                    <div className="spinner mx-auto scale-75"></div>
                                </div>
                            ) : notifications.length > 0 ? (
                                <div className="divide-y divide-white/5">
                                    {notifications.map((notif) => (
                                        <motion.div
                                            key={notif.id}
                                            whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                                            className={`p-4 flex gap-4 items-start cursor-pointer hover:bg-white/5 transition-colors ${!notif.isRead ? 'bg-red-500/5' : ''}`}
                                        >
                                            <div className="mt-1">
                                                {notif.type === 'LIKE' && <Heart size={18} className="text-red-500" fill="currentColor" />}
                                                {notif.type === 'COMMENT' && <MessageCircle size={18} className="text-blue-400" />}
                                                {notif.type === 'FOLLOW' && <UserPlus size={18} className="text-amber-400" />}
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm text-gray-200">{notif.message}</p>
                                                <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider">
                                                    {new Date(notif.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-12 text-center text-gray-500">
                                    No new notifications
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-white/10 text-center bg-white/5">
                            <button
                                onClick={() => {
                                    onClose();
                                    window.location.href = '/notifications';
                                }}
                                className="text-sm text-red-400 font-semibold hover:text-red-300 transition-colors"
                            >
                                View all activity
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default NotificationsPopup;
