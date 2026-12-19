import { useState, useEffect } from 'react';
import GlassCard from '../components/GlassCard';
import { motion } from 'framer-motion';
import { Bell, Heart, MessageCircle, UserPlus, Check } from 'lucide-react';
import api from '../utils/api';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchNotifications().then(() => {
            // After fetching, if there are unread notifications, mark them as read
            markAllAsReadSilently();
        });
    }, []);

    const fetchNotifications = async () => {
        try {
            const response = await api.get('/users/me/notifications');
            setNotifications(response.data);
            return response.data;
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const markAllAsReadSilently = async () => {
        try {
            const token = localStorage.getItem('token');
            const unreadIds = notifications
                .filter(n => !n.isRead)
                .map(n => n.id);

            if (unreadIds.length === 0) return;

            await Promise.all(unreadIds.map(id =>
                api.put(`/users/me/notifications/${id}/read`, {})
            ));

            // We don't necessarily need to update state if we want them to still 'look' unread
            // until the next refresh, but usually it's better to update.
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const markAllAsRead = async () => {
        await markAllAsReadSilently();
    };

    const getIcon = (type) => {
        switch (type) {
            case 'LIKE': return <Heart size={20} className="text-red-500" fill="currentColor" />;
            case 'COMMENT': return <MessageCircle size={20} className="text-blue-400" />;
            case 'FOLLOW': return <UserPlus size={20} className="text-amber-400" />;
            default: return <Bell size={20} />;
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-3xl">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Notifications</h1>
                        <p className="text-gray-400">Stay updated with your activity</p>
                    </div>
                    {notifications.length > 0 && (
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={markAllAsRead}
                            className="glass-button-secondary flex items-center gap-2"
                        >
                            <Check size={18} />
                            <span>Mark all as read</span>
                        </motion.button>
                    )}
                </header>

                {notifications.length > 0 ? (
                    <div className="space-y-4">
                        {notifications.map((notif, index) => (
                            <motion.div
                                key={notif.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <GlassCard className={`p-4 flex items-center gap-4 ${!notif.isRead ? 'border-l-4 border-l-red-500' : ''}`}>
                                    <div className="w-12 h-12 rounded-full glass-panel flex items-center justify-center">
                                        {getIcon(notif.type)}
                                    </div>
                                    <div className="flex-1">
                                        <p className={`${notif.isRead ? 'text-gray-400' : 'text-white font-medium'}`}>
                                            {notif.message}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {new Date(notif.createdAt).toLocaleString()}
                                        </p>
                                    </div>
                                    {!notif.isRead && (
                                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                    )}
                                </GlassCard>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 glass-panel">
                        <Bell size={60} className="mx-auto mb-4 text-gray-600" />
                        <h3 className="text-xl text-white font-semibold mb-2">No Notifications</h3>
                        <p className="text-gray-400">You're all caught up! Check back later for updates.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Notifications;
