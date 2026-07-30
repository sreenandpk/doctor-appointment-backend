const { User } = require('../models');
const { verifyToken } = require('../utils/jwt');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: { message: 'Authentication token is required' }
      });
    }

    let token = authHeader.split(' ')[1];
    // Strip wrapping quotes if sent by the client
    if (token.startsWith('"') && token.endsWith('"')) {
      token = token.slice(1, -1);
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      return res.status(401).json({
        error: { message: 'Invalid or expired access token' }
      });
    }

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({
        error: { message: 'User not found or deleted' }
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        error: { message: 'User account is inactive' }
      });
    }

    // Token versioning strategy check
    if (decoded.tokenVersion === undefined || decoded.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({
        error: { message: 'Access token has been revoked or is no longer valid' }
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = authMiddleware;
