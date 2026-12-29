import { ScryptPasswordHasher } from './scrypt-password-hasher';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('generates salted hashes and verifies the matching password', async () => {
    const firstHash = await hasher.hash('Correct horse battery staple');
    const secondHash = await hasher.hash('Correct horse battery staple');

    expect(firstHash).not.toBe(secondHash);
    await expect(hasher.verify('Correct horse battery staple', firstHash)).resolves.toBe(
      true,
    );
    await expect(hasher.verify('incorrect', firstHash)).resolves.toBe(false);
  });

  it('rejects malformed or unsupported stored hashes', async () => {
    await expect(hasher.verify('password', 'not-a-scrypt-hash')).resolves.toBe(
      false,
    );
  });
});
