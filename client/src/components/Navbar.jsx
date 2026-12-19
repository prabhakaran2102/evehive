import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Compass, Bell, PlusSquare, User, LogOut, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import api from '../utils/api';

const Navbar = () => {
    const location = useLocation();
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const response = await api.get(`/users/me/notifications?t=${Date.now()}`);
                const unread = response.data.filter(n => !n.isRead).length;
                setUnreadCount(unread);
            } catch (error) {
                // Interceptor handles globally
            }
        };

        fetchNotifications();
        const interval = setInterval(fetchNotifications, 15000); // Check every 15 seconds
        return () => clearInterval(interval);
    }, []);

    const navItems = [
        { title: 'Home', icon: Home, path: '/' },
        { title: 'Suggestions', icon: Sparkles, path: '/suggestions' },
        { title: 'Explore', icon: Compass, path: '/explore' },
        { title: 'Search', icon: Search, path: '/search' },
        {
            title: 'Notifications',
            icon: Bell,
            path: '/notifications',
            badge: unreadCount > 0 ? unreadCount : null
        },
        { title: 'Create', icon: PlusSquare, path: '/upload' },
        { title: 'Profile', icon: User, path: '/profile' },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    };

    return (
        <nav className="fixed left-0 top-0 h-screen w-64 glass-panel no-transform rounded-none border-r border-white/10 p-6 flex flex-col z-50">
            <div className="mb-12 px-2">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent">
                    EVEHIVE
                </h1>
            </div>

            <div className="flex-1 space-y-2">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link key={item.path} to={item.path}>
                            <motion.div
                                whileHover={{ x: 5 }}
                                whileTap={{ scale: 0.95 }}
                                className={`nav-item ${isActive ? 'active' : ''} relative`}
                            >
                                <div className="relative inline-flex">
                                    <item.icon size={26} className="relative z-0" />
                                    {item.badge && (
                                        <span className={item.title === 'Notifications'
                                            ? 'notification-dot w-3 h-3 -top-0.5 -right-0.5 z-50'
                                            : 'absolute -top-1.5 -right-2 bg-red-500 text-white rounded-full font-bold border-2 border-slate-900 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[9px] z-50 shadow-lg'}>
                                            {item.title === 'Notifications' ? '' : item.badge}
                                        </span>
                                    )}
                                </div>
                                <span className="font-medium text-lg">{item.title}</span>
                            </motion.div>
                        </Link>
                    );
                })}
            </div>

            <motion.button
                whileHover={{ x: 5 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleLogout}
                className="nav-item text-gray-400 hover:text-red-500 mt-auto"
            >
                <LogOut size={24} />
                <span className="font-medium text-lg">Logout</span>
            </motion.button>
        </nav>
    );
};

export default Navbar;
