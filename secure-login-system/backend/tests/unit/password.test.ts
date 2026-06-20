import { hashPassword, verifyPassword, needsRehash } from '../../src/utils/password';

describe('Password Hashing (Argon2id)', () => {
  const plaintext = 'TestPassword@2026';

  it('hashes a password without storing plaintext', async () => {
    const hash = await hashPassword(plaintext);
    expect(hash).not.toBe(plaintext);
    expect(hash).toMatch(/^\$argon2id\$/);
  });

  it('produces different hashes for the same password (salt)', async () => {
    const h1 = await hashPassword(plaintext);
    const h2 = await hashPassword(plaintext);
    expect(h1).not.toBe(h2);
  });

  it('verifies a correct password', async () => {
    const hash = await hashPassword(plaintext);
    expect(await verifyPassword(hash, plaintext)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword(plaintext);
    expect(await verifyPassword(hash, 'WrongPassword@1')).toBe(false);
  });
});
