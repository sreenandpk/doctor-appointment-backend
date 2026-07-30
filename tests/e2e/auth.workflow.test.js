const request = require('supertest');
const app = require('../../src/app');
const { validDoctor } = require('../fixtures/user.fixture');

describe('E2E Doctor Authentication Workflow Tests', () => {
  it('should run the complete Doctor Login -> Profile -> Refresh -> Logout -> Rejection E2E cycle', async () => {
    // 1. Doctor Login
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send(validDoctor);

    expect(loginRes.status).toBe(200);
    const tokenA = loginRes.body.accessToken;
    const refreshA = loginRes.body.refreshToken;
    expect(tokenA).toBeDefined();
    expect(refreshA).toBeDefined();

    // 2. GET Profile with token A
    const profileResA = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(profileResA.status).toBe(200);
    expect(profileResA.body.user.email).toBe(validDoctor.email);

    // 3. Refresh Token Rotation (generates Token B, invalidates Token A)
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshA });

    expect(refreshRes.status).toBe(200);
    const tokenB = refreshRes.body.accessToken;
    const refreshB = refreshRes.body.refreshToken;
    expect(tokenB).toBeDefined();
    expect(refreshB).toBeDefined();

    // 4. GET Profile with token B
    const profileResB = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(profileResB.status).toBe(200);
    expect(profileResB.body.user.email).toBe(validDoctor.email);

    // 5. Verify old token A is rejected
    const profileResAAfterRefresh = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(profileResAAfterRefresh.status).toBe(401);

    // 6. Logout using Token B and Refresh B
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ refreshToken: refreshB });

    expect(logoutRes.status).toBe(200);

    // 7. Verify Token B is rejected after logout
    const profileResBAfterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(profileResBAfterLogout.status).toBe(401);

    // 8. Verify old refresh token is rejected
    const reuseRefreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshB });
    expect(reuseRefreshRes.status).toBe(401);
  });
});
