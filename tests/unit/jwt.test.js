const {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  hashToken
} = require('../../src/utils/jwt');
const jwt = require('jsonwebtoken');

describe('JWT Utilities Unit Tests', () => {
  const mockUser = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'test@example.com',
    role: 'DOCTOR',
    tokenVersion: 1
  };

  it('should generate an access token with correct payload properties', () => {
    const token = generateAccessToken(mockUser);
    expect(token).toBeDefined();

    const decoded = jwt.decode(token);
    expect(decoded.sub).toBe(mockUser.id);
    expect(decoded.id).toBe(mockUser.id);
    expect(decoded.role).toBe(mockUser.role);
    expect(decoded.tokenVersion).toBe(mockUser.tokenVersion);
    expect(decoded.exp - decoded.iat).toBe(15 * 60); // 15 minutes
  });

  it('should generate a refresh token with correct payload properties', () => {
    const token = generateRefreshToken(mockUser);
    expect(token).toBeDefined();

    const decoded = jwt.decode(token);
    expect(decoded.id).toBe(mockUser.id);
    expect(decoded.role).toBe(mockUser.role);
    expect(decoded.jti).toBeDefined();
    expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60); // 7 days
  });

  it('should verify a valid generated token', () => {
    const token = generateAccessToken(mockUser);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(mockUser.id);
  });

  it('should fail verification for invalid/altered tokens', () => {
    expect(() => {
      verifyToken('invalid.jwt.token');
    }).toThrow();
  });

  it('should generate a deterministic SHA-256 hash', () => {
    const token = 'myRawTokenString';
    const hash = hashToken(token);
    expect(hash).toBeDefined();
    expect(hash.length).toBe(64); // SHA-256 length is 64 hex characters
    expect(hash).toBe('d2035f462823b572d4e20eaad79c7e11da7d2d622194b4ca51bf6d87072ac2b6');
  });
});
