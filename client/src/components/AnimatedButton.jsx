import { motion } from 'framer-motion';

const buttonVariants = {
    rest: { scale: 1 },
    hover: {
        scale: 1.05,
        transition: {
            duration: 0.2,
            ease: "easeOut"
        }
    },
    tap: {
        scale: 0.95,
        transition: {
            duration: 0.1,
            ease: "easeIn"
        }
    }
};

const AnimatedButton = ({
    children,
    onClick,
    className = '',
    variant = 'primary',
    type = 'button',
    disabled = false,
    icon: Icon
}) => {
    const baseClass = variant === 'primary'
        ? 'glass-button'
        : 'glass-button-secondary';

    return (
        <motion.button
            variants={buttonVariants}
            initial="rest"
            whileHover={!disabled ? "hover" : "rest"}
            whileTap={!disabled ? "tap" : "rest"}
            onClick={onClick}
            type={type}
            disabled={disabled}
            className={`${baseClass} flex items-center justify-center gap-2 ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''
                }`}
        >
            {Icon && <Icon size={20} />}
            {children}
        </motion.button>
    );
};

export default AnimatedButton;
