const request = require('supertest');
const app = require('../../src/app');
const { User } = require('../../src/models');
const { generateAccessToken } = require('../../src/utils/jwt');
const { hashPassword } = require('../../src/utils/password');

/**
 * Perform login request and return access and refresh tokens.
 */
async function loginUser(email, password) {
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });
  return res.body;
}

/**
 * Generate a direct JWT access token for a user record.
 */
function createAuthToken(user) {
  return generateAccessToken(user);
}

/**
 * Helper to execute an authenticated request with the Bearer token.
 */
function authenticatedRequest(agentMethod, path, token) {
  return agentMethod(path).set('Authorization', `Bearer ${token}`);
}

/**
 * User Factory to create a user on the fly if needed for dynamic tests.
 */
async function createUser(attributes = {}) {
  const defaultPassword = 'password123';
  const hashedPassword = await hashPassword(attributes.password || defaultPassword);
  
  return await User.create({
    email: attributes.email || `test-${Date.now()}@example.com`,
    password: hashedPassword,
    role: attributes.role || 'PATIENT',
    isActive: attributes.isActive !== undefined ? attributes.isActive : true,
    tokenVersion: attributes.tokenVersion || 1
  });
}

module.exports = {
  loginUser,
  createAuthToken,
  authenticatedRequest,
  createUser
};
