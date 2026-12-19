import { motion } from 'framer-motion';

const GlassCard = ({ children, className = '', delay = 0 }) => {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.4,
                delay,
                ease: [0.23, 1, 0.32, 1] // Snappy cubic-bezier
            }}
            className={`glass-panel p-6 ${className}`}
            style={{ backfaceVisibility: 'hidden' }}
        >
            {children}
        </motion.div>
    );
};

export default GlassCard;
