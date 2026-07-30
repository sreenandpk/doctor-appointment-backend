const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_me';
const JWT_EXPIRES_IN = '15m'; // Access Token expires in 15 minutes
const JWT_REFRESH_EXPIRES_IN = '7d'; // Refresh Token expires in 7 days

/**
 * Generate Access Token.
 * @param {object} user - User record or payload.
 * @returns {string} Signed JWT.
 */
function generateAccessToken(user) {
  return jwt.sign(
    { 
      sub: user.id, 
      id: user.id, 
      role: user.role, 
      tokenVersion: user.tokenVersion 
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Generate Refresh Token.
 * @param {object} user - User record or payload.
 * @returns {string} Signed JWT.
 */
function generateRefreshToken(user) {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role,
      jti: crypto.randomUUID()
    },
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );
}

/**
 * Verify access or refresh token.
 * @param {string} token - Signed JWT.
 * @returns {object} Decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * Hash a token using SHA-256 for database storage.
 * @param {string} token - Raw token string.
 * @returns {string} Hex-encoded SHA-256 hash.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  hashToken
};
