const jwt = require('jsonwebtoken');

const optionalAuth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            req.user = null;
            return next();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
        req.user = { userId: decoded.userId };
        next();
    } catch (error) {
        // If token is invalid, we treat it as if no token was provided (public view)
        req.user = null;
        next();
    }
};

module.exports = optionalAuth;
