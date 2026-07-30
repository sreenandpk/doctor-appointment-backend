const request = require('supertest');
const app = require('../../src/app');
const { User, RefreshToken } = require('../../src/models');
const { validDoctor, validPatient, invalidEmail, wrongPassword } = require('../fixtures/user.fixture');
const { hashToken } = require('../../src/utils/jwt');
const jwt = require('jsonwebtoken');

describe('Auth Endpoints Integration Tests', () => {
  describe('POST /api/v1/auth/login', () => {
    it('should successfully authenticate doctor with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.email).toBe(validDoctor.email);
      expect(res.body.user.role).toBe('DOCTOR');
    });

    it('should successfully authenticate patient with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send(validPatient);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(validPatient.email);
      expect(res.body.user.role).toBe('PATIENT');
    });

    it('should reject login if password is incorrect', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send(wrongPassword);

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('should reject login if email format is invalid', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send(invalidEmail);

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return authenticated user details for valid token', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);
      const token = loginRes.body.accessToken;

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(validDoctor.email);
      expect(res.body.user.role).toBe('DOCTOR');
    });

    it('should return 401 if authorization header is missing', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Authentication token is required');
    });

    it('should return 401 if token is expired', async () => {
      const expiredToken = jwt.sign(
        { id: '00000000-0000-4000-8000-000000000001', role: 'DOCTOR', tokenVersion: 1 },
        process.env.JWT_SECRET || 'super_secret_jwt_key_for_testing_purposes_only',
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid or expired access token');
    });

    it('should return 401 if tokenVersion in access token is invalid/revoked', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);
      const token = loginRes.body.accessToken;

      // Manually increment token version in database
      const user = await User.findOne({ where: { email: validDoctor.email } });
      user.tokenVersion += 1;
      await user.save();

      // Attempt to access with the old token
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Access token has been revoked or is no longer valid');
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('should rotate access and refresh tokens successfully', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);
      const oldRefreshToken = loginRes.body.refreshToken;

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: oldRefreshToken });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');

      // Verify the old refresh token is marked as revoked in the database
      const oldHash = hashToken(oldRefreshToken);
      const oldTokenRecord = await RefreshToken.findOne({
        where: { tokenHash: oldHash }
      });
      expect(oldTokenRecord.revokedAt).not.toBeNull();
    });

    it('should reject refresh rotation if refresh token is revoked/reused', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);
      const oldRefreshToken = loginRes.body.refreshToken;

      // Rotate once
      await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: oldRefreshToken });

      // Attempt rotation again with the same token
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: oldRefreshToken });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid or expired refresh token');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should successfully log out and invalidate refresh tokens', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send(validDoctor);
      const { accessToken, refreshToken } = loginRes.body;

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Logged out successfully');

      // Verify old refresh token is revoked
      const oldHash = hashToken(refreshToken);
      const oldTokenRecord = await RefreshToken.findOne({
        where: { tokenHash: oldHash }
      });
      expect(oldTokenRecord.revokedAt).not.toBeNull();

      // Verify access token is revoked due to version increment
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(meRes.status).toBe(401);
    });
  });
});
