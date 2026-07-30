const app = require('../src/app');
const { RefreshToken } = require('../src/models');
const { hashToken } = require('../src/utils/jwt');
const jwt = require('jsonwebtoken');
const http = require('http');

let server;
const PORT = 3001;
const baseUrl = `http://localhost:${PORT}/api/v1/auth`;

// Helper to make request
function makeRequest(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = `${baseUrl}${path}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, body: parsed });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  try {
    console.log('Starting Authentication tests...');

    // Start temporary test server
    server = app.listen(PORT);
    console.log(`Test server listening on port ${PORT}`);

    // Test 1: Doctor Login (Valid)
    console.log('\nTest 1: Valid Doctor Login');
    const doctorLoginRes = await makeRequest('POST', '/login', {
      email: 'doctor1@example.com',
      password: 'password123'
    });
    if (
      doctorLoginRes.status !== 200 ||
      !doctorLoginRes.body.accessToken ||
      !doctorLoginRes.body.refreshToken
    ) {
      throw new Error(`Doctor login failed: ${JSON.stringify(doctorLoginRes)}`);
    }
    console.log('✓ Valid Doctor Login Succeeded');
    const doctorAccessToken = doctorLoginRes.body.accessToken;
    const doctorRefreshToken = doctorLoginRes.body.refreshToken;

    // Test 2: Patient Login (Valid)
    console.log('\nTest 2: Valid Patient Login');
    const patientLoginRes = await makeRequest('POST', '/login', {
      email: 'patient1@example.com',
      password: 'password123'
    });
    if (
      patientLoginRes.status !== 200 ||
      !patientLoginRes.body.accessToken ||
      !patientLoginRes.body.refreshToken
    ) {
      throw new Error(`Patient login failed: ${JSON.stringify(patientLoginRes)}`);
    }
    console.log('✓ Valid Patient Login Succeeded');
    // Test 3: Login with Invalid Password
    console.log('\nTest 3: Login with Invalid Password');
    const invalidPasswordRes = await makeRequest('POST', '/login', {
      email: 'doctor1@example.com',
      password: 'wrongpassword'
    });
    if (invalidPasswordRes.status !== 401) {
      throw new Error(`Expected 401 for wrong password, got ${invalidPasswordRes.status}`);
    }
    console.log('✓ Invalid password login correctly rejected with 401');

    // Test 4: Login with Invalid Email Format
    console.log('\nTest 4: Login with Invalid Email Format');
    const invalidEmailRes = await makeRequest('POST', '/login', {
      email: 'notanemail',
      password: 'password123'
    });
    if (invalidEmailRes.status !== 400) {
      throw new Error(`Expected 400 for wrong email format, got ${invalidEmailRes.status}`);
    }
    console.log('✓ Invalid email format correctly rejected with 400');

    // Test 5: GET /me (Protected)
    console.log('\nTest 5: GET /me (Valid Token)');
    const getMeRes = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${doctorAccessToken}`
    });
    if (getMeRes.status !== 200 || getMeRes.body.user.email !== 'doctor1@example.com') {
      throw new Error(`GET /me failed: ${JSON.stringify(getMeRes)}`);
    }
    console.log('✓ GET /me Succeeded');

    // Test 6: GET /me (Invalid/No Token)
    console.log('\nTest 6: GET /me (No Token)');
    const getMeNoTokenRes = await makeRequest('GET', '/me');
    if (getMeNoTokenRes.status !== 401) {
      throw new Error(`Expected 401 for no token, got ${getMeNoTokenRes.status}`);
    }
    console.log('✓ GET /me correctly blocked without token');

    // Test 7: GET /me (Expired Token)
    console.log('\nTest 7: GET /me (Expired Token)');
    // Generate an already expired token
    const expiredToken = jwt.sign(
      { id: 'some-id', email: 'test@example.com', role: 'DOCTOR' },
      process.env.JWT_SECRET || 'super_secret_jwt_key_change_me',
      { expiresIn: '-1s' }
    );
    const getMeExpiredTokenRes = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${expiredToken}`
    });
    if (getMeExpiredTokenRes.status !== 401) {
      throw new Error(`Expected 401 for expired token, got ${getMeExpiredTokenRes.status}`);
    }
    console.log('✓ GET /me correctly blocked with expired token');

    // Test 8: Refresh Token Rotation
    console.log('\nTest 8: Refresh Token Rotation');
    const refreshRes = await makeRequest('POST', '/refresh', {
      refreshToken: doctorRefreshToken
    });
    if (
      refreshRes.status !== 200 ||
      !refreshRes.body.accessToken ||
      !refreshRes.body.refreshToken
    ) {
      throw new Error(`Refresh failed: ${JSON.stringify(refreshRes)}`);
    }
    console.log('✓ Refresh Token Rotation Succeeded');
    const newAccessToken = refreshRes.body.accessToken;
    const newRefreshToken = refreshRes.body.refreshToken;

    // Verify old refresh token was invalidated/revoked
    const oldTokenRecord = await RefreshToken.findOne({
      where: { tokenHash: hashToken(doctorRefreshToken) }
    });
    if (!oldTokenRecord || !oldTokenRecord.revokedAt) {
      throw new Error('Old refresh token was not marked as revoked in database');
    }
    console.log('✓ Old Refresh Token correctly marked as revoked in DB');

    // Test 9: Logout
    console.log('\nTest 9: Logout & Token Revocation');
    const logoutRes = await makeRequest(
      'POST',
      '/logout',
      {
        refreshToken: newRefreshToken
      },
      {
        Authorization: `Bearer ${newAccessToken}`
      }
    );
    if (logoutRes.status !== 200) {
      throw new Error(`Logout failed: ${JSON.stringify(logoutRes)}`);
    }
    console.log('✓ Logout request completed successfully');

    // Verify refresh token was revoked
    const logoutTokenRecord = await RefreshToken.findOne({
      where: { tokenHash: hashToken(newRefreshToken) }
    });
    if (!logoutTokenRecord || !logoutTokenRecord.revokedAt) {
      throw new Error('Refresh token was not revoked in DB after logout');
    }
    console.log('✓ Refresh token successfully revoked in DB');

    console.log('\n======================================');
    console.log('All Authentication tests passed successfully!');
    console.log('======================================');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('Test Suite Failed:', error);
    if (server) server.close();
    process.exit(1);
  }
}

runTests();
