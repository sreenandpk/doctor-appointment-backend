const { hashPassword, comparePassword } = require('../../src/utils/password');

describe('Password Utilities Unit Tests', () => {
  it('should successfully hash a plain text password', async () => {
    const password = 'mySecurePassword123';
    const hash = await hashPassword(password);
    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);
    expect(hash.startsWith('$2b$')).toBe(true); // Default bcrypt salt representation
  });

  it('should verify matching plain text passwords', async () => {
    const password = 'mySecurePassword123';
    const hash = await hashPassword(password);
    const isMatch = await comparePassword(password, hash);
    expect(isMatch).toBe(true);
  });

  it('should reject wrong passwords during verification', async () => {
    const password = 'mySecurePassword123';
    const hash = await hashPassword(password);
    const isMatch = await comparePassword('wrongPassword', hash);
    expect(isMatch).toBe(false);
  });
});
