import { InvalidCredentialsError } from '../../domain/auth.errors';
import { AuthenticateUserUseCase } from './authenticate-user.use-case';

describe('AuthenticateUserUseCase', () => {
  it('normalizes email and issues a token only after password verification', async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue({
        id: 'user-id',
        email: 'admin@example.test',
        passwordHash: 'stored-hash',
      }),
    };
    const passwords = {
      hash: jest.fn(),
      verify: jest.fn().mockResolvedValue(true),
    };
    const tokens = { issue: jest.fn().mockResolvedValue('signed-jwt') };
    const useCase = new AuthenticateUserUseCase(
      users,
      passwords,
      tokens,
    );

    await expect(
      useCase.execute(' Admin@Example.Test ', 'CorrectPassword123'),
    ).resolves.toEqual({
      token: 'signed-jwt',
      user: { id: 'user-id', email: 'admin@example.test' },
    });
    expect(users.findByEmail).toHaveBeenCalledWith('admin@example.test');
    expect(tokens.issue).toHaveBeenCalledWith({
      sub: 'user-id',
      email: 'admin@example.test',
    });
  });

  it('returns the same authentication error when the user does not exist', async () => {
    const users = { findByEmail: jest.fn().mockResolvedValue(null) };
    const passwords = {
      hash: jest.fn(),
      verify: jest.fn().mockResolvedValue(false),
    };
    const tokens = { issue: jest.fn() };
    const useCase = new AuthenticateUserUseCase(
      users,
      passwords,
      tokens,
    );

    await expect(
      useCase.execute('unknown@example.test', 'wrong-password'),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(passwords.verify).toHaveBeenCalled();
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});
