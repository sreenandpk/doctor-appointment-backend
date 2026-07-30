const app = require('../src/app');
const { RefreshToken } = require('../src/models');
const http = require('http');

let server;
const PORT = 3002;
const baseUrl = `http://localhost:${PORT}/api/v1/auth`;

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
    console.log('Starting Token Versioning and Revocation tests...');

    // Clear any leftover refresh tokens to prevent duplicate lookup issues in the test
    await RefreshToken.destroy({ where: {} });
    console.log('Cleared database refresh tokens.');

    server = app.listen(PORT);
    console.log(`Test server listening on port ${PORT}`);

    // --- Scenario 1 ---
    console.log('\n--- Scenario 1: Login & Access ---');
    const loginRes = await makeRequest('POST', '/login', {
      email: 'doctor1@example.com',
      password: 'password123'
    });
    if (loginRes.status !== 200) {
      throw new Error(`Login failed with status ${loginRes.status}`);
    }
    const tokenA = loginRes.body.accessToken;
    const refreshA = loginRes.body.refreshToken;
    console.log('✓ Received Token A');

    const meResA = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${tokenA}`
    });
    if (meResA.status !== 200) {
      throw new Error(`GET /me with Token A failed with status ${meResA.status}`);
    }
    console.log('✓ GET /me with Access Token A returned 200 OK');

    // --- Scenario 2 ---
    console.log('\n--- Scenario 2: Refresh Token Rotation ---');
    const refreshRes = await makeRequest('POST', '/refresh', {
      refreshToken: refreshA
    });
    if (refreshRes.status !== 200) {
      throw new Error(`Refresh failed with status ${refreshRes.status}`);
    }
    const tokenB = refreshRes.body.accessToken;
    const refreshB = refreshRes.body.refreshToken;
    console.log('✓ Received Token B from Rotation');

    // Verify Access Token A is now invalid/revoked
    const meResAAfterRotation = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${tokenA}`
    });
    if (meResAAfterRotation.status !== 401) {
      throw new Error(`Expected 401 for revoked Token A, got ${meResAAfterRotation.status}`);
    }
    if (
      meResAAfterRotation.body.error.message !==
      'Access token has been revoked or is no longer valid'
    ) {
      throw new Error(`Unexpected error message: ${JSON.stringify(meResAAfterRotation.body)}`);
    }
    console.log('✓ Accessing /me with revoked Access Token A correctly returned 401 Unauthorized');

    // Verify Access Token B is valid
    const meResB = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${tokenB}`
    });
    if (meResB.status !== 200) {
      throw new Error(`Expected 200 for active Token B, got ${meResB.status}`);
    }
    console.log('✓ Accessing /me with active Access Token B returned 200 OK');

    // --- Scenario 3 ---
    console.log('\n--- Scenario 3: Logout ---');
    const logoutRes = await makeRequest(
      'POST',
      '/logout',
      {
        refreshToken: refreshB
      },
      {
        Authorization: `Bearer ${tokenB}`
      }
    );
    if (logoutRes.status !== 200) {
      throw new Error(`Logout failed with status ${logoutRes.status}`);
    }
    console.log('✓ Logout request succeeded');

    // Verify Access Token B is now invalid/revoked
    const meResBAfterLogout = await makeRequest('GET', '/me', null, {
      Authorization: `Bearer ${tokenB}`
    });
    if (meResBAfterLogout.status !== 401) {
      throw new Error(`Expected 401 for Token B after logout, got ${meResBAfterLogout.status}`);
    }
    console.log(
      '✓ Accessing /me with Access Token B after logout correctly returned 401 Unauthorized'
    );

    // --- Scenario 4 ---
    console.log('\n--- Scenario 4: Re-use Old Refresh Token ---');
    const reuseRefreshRes = await makeRequest('POST', '/refresh', {
      refreshToken: refreshA
    });
    if (reuseRefreshRes.status !== 401) {
      throw new Error(
        `Expected 401 for expired/revoked refresh token, got ${reuseRefreshRes.status}`
      );
    }
    console.log(
      '✓ Attempting to refresh using old refresh token correctly returned 401 Unauthorized'
    );

    console.log('\n======================================================');
    console.log('All 4 Token Versioning Revocation scenarios verified successfully!');
    console.log('======================================================');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('Revocation verification failed:', error);
    if (server) server.close();
    process.exit(1);
  }
}

runTests();
