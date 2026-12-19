import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
import AnimatedButton from '../components/AnimatedButton';
import { UserPlus, Sparkles, Mail, Lock, User } from 'lucide-react';
import api from '../utils/api';

const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        if (formData.password !== formData.confirmPassword) {
            alert("Passwords don't match!");
            setIsLoading(false);
            return;
        }

        try {
            await api.post('/auth/register', {
                username: formData.username,
                email: formData.email,
                password: formData.password
            });
            alert('Registration successful! Please login.');
            window.location.href = '/login';
        } catch (error) {
            console.error('Registration error:', error);
            alert(error.response?.data?.message || 'Registration failed');
        } finally {
            setIsLoading(false);
        }
    };

    const inputFields = [
        { id: 'username', label: 'Username', type: 'text', icon: User, placeholder: 'johndoe' },
        { id: 'email', label: 'Email', type: 'email', icon: Mail, placeholder: 'you@example.com' },
        { id: 'password', label: 'Password', type: 'password', icon: Lock, placeholder: '••••••••' },
        { id: 'confirmPassword', label: 'Confirm Password', type: 'password', icon: Lock, placeholder: '••••••••' }
    ];

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
            {/* Animated Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <motion.div
                    className="absolute top-1/3 left-1/3 w-96 h-96 bg-amber-600/20 rounded-full blur-3xl"
                    animate={{
                        scale: [1, 1.3, 1],
                        x: [0, 50, 0],
                        y: [0, 30, 0],
                    }}
                    transition={{
                        duration: 10,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />
                <motion.div
                    className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-red-600/20 rounded-full blur-3xl"
                    animate={{
                        scale: [1.3, 1, 1.3],
                        x: [0, -50, 0],
                        y: [0, -30, 0],
                    }}
                    transition={{
                        duration: 10,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 1
                    }}
                />
            </div>

            <GlassCard className="w-full max-w-md relative z-10 p-8">
                {/* Logo */}
                <div className="text-center mb-6">
                    <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 260,
                            damping: 20
                        }}
                        className="inline-flex items-center justify-center w-16 h-16 mb-3 bg-gradient-to-br from-amber-500 to-red-500 rounded-2xl"
                    >
                        <Sparkles className="text-white" size={32} />
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-3xl font-bold bg-gradient-to-r from-amber-500 via-red-400 to-red-500 bg-clip-text text-transparent mb-1"
                    >
                        Join EVEHIVE
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="text-gray-400 text-sm"
                    >
                        Start discovering amazing events
                    </motion.p>
                </div>

                {/* Form */}
                <motion.form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    {inputFields.map((field, index) => (
                        <motion.div
                            key={field.id}
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: 0.5 + index * 0.1 }}
                        >
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                {field.label}
                            </label>
                            <div className="relative">
                                <field.icon
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    size={18}
                                />
                                <input
                                    type={field.type}
                                    className="w-full glass-input pl-10"
                                    placeholder={field.placeholder}
                                    value={formData[field.id]}
                                    onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                                    required
                                />
                            </div>
                        </motion.div>
                    ))}

                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.9 }}
                        className="pt-2"
                    >
                        <AnimatedButton
                            type="submit"
                            className="w-full"
                            disabled={isLoading}
                            icon={UserPlus}
                        >
                            {isLoading ? (
                                <>
                                    <span className="spinner"></span>
                                    <span>Creating Account...</span>
                                </>
                            ) : (
                                'Create Account'
                            )}
                        </AnimatedButton>
                    </motion.div>
                </motion.form>

                {/* Footer */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1 }}
                    className="mt-6 text-center text-sm text-gray-400"
                >
                    Already have an account?{' '}
                    <Link
                        to="/login"
                        className="text-red-400 hover:text-red-300 transition-colors font-medium inline-flex items-center gap-1 group"
                    >
                        <span>Sign In</span>
                        <motion.span
                            className="inline-block"
                            whileHover={{ x: 3 }}
                        >
                            →
                        </motion.span>
                    </Link>
                </motion.div>
            </GlassCard>
        </div>
    );
};

export default Register;
