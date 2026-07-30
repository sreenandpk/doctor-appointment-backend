const express = require('express');
const router = express.Router();
const { login, refresh, logout, me } = require('../controllers/auth.controller');
const { validateLogin, validateRefresh } = require('../validators/auth.validator');
const authMiddleware = require('../middleware/auth.middleware');

/**
 * @openapi
 * /api/v1/auth/login:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: User Login
 *     description: Authenticate a user (Doctor or Patient) with their credentials and receive access and refresh tokens.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: doctor1@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login successful.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     email:
 *                       type: string
 *                       format: email
 *                     role:
 *                       type: string
 *                       enum: [DOCTOR, PATIENT]
 *             example:
 *               accessToken: "eyJhbGciOi..."
 *               refreshToken: "eyJhbGciOi..."
 *               user:
 *                 id: "00000000-0000-4000-8000-000000000001"
 *                 email: "doctor1@example.com"
 *                 role: "DOCTOR"
 *       400:
 *         description: Validation error.
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Validation failed"
 *                 details:
 *                   - field: "email"
 *                     message: "Invalid email format"
 *       401:
 *         description: Unauthorized (Invalid credentials).
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Invalid email or password"
 *       500:
 *         description: Internal server error.
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Internal Server Error"
 */
router.post('/login', validateLogin, login);

/**
 * @openapi
 * /api/v1/auth/refresh:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Refresh Tokens
 *     description: Rotate access and refresh tokens by passing a valid refresh token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: "<refresh_token>"
 *     responses:
 *       200:
 *         description: Token rotation successful.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *             example:
 *               accessToken: "eyJhbGciOiNewAccess..."
 *               refreshToken: "eyJhbGciOiNewRefresh..."
 *       400:
 *         description: Missing refresh token validation error.
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Validation failed"
 *                 details:
 *                   - field: "refreshToken"
 *                     message: "Refresh token is required"
 *       401:
 *         description: Invalid or expired refresh token.
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Invalid or expired refresh token"
 *       500:
 *         description: Internal server error.
 */
router.post('/refresh', validateRefresh, refresh);

/**
 * @openapi
 * /api/v1/auth/logout:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: User Logout
 *     description: Revoke a user's refresh token and end the session.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: "<refresh_token>"
 *     responses:
 *       200:
 *         description: Logout successful.
 *         content:
 *           application/json:
 *             example:
 *               message: "Logged out successfully"
 *       401:
 *         description: Unauthorized (Invalid or missing access token).
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Invalid or expired access token"
 *       500:
 *         description: Internal server error.
 */
router.post('/logout', authMiddleware, logout);

/**
 * @openapi
 * /api/v1/auth/me:
 *   get:
 *     tags:
 *       - Authentication
 *     summary: Get Current User Profile
 *     description: Retrieve details of the currently authenticated user.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile successfully retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     email:
 *                       type: string
 *                       format: email
 *                     role:
 *                       type: string
 *                       enum: [DOCTOR, PATIENT]
 *                     isActive:
 *                       type: boolean
 *             example:
 *               user:
 *                 id: "00000000-0000-4000-8000-000000000001"
 *                 email: "doctor1@example.com"
 *                 role: "DOCTOR"
 *                 isActive: true
 *       401:
 *         description: Unauthorized (Invalid or missing access token).
 *         content:
 *           application/json:
 *             example:
 *               error:
 *                 message: "Invalid or expired access token"
 *       500:
 *         description: Internal server error.
 */
router.get('/me', authMiddleware, me);

module.exports = router;
