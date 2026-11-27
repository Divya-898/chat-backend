import { InMemoryUserRepository } from '../../src/repositories/in-memory/in-memory-user.repository';
import { UserService } from '../../src/services/user.service';
import { NotFoundError } from '../../src/errors/AppError';

describe('UserService Unit Tests', () => {
  let userRepo: InMemoryUserRepository;
  let userService: UserService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    userService = new UserService(userRepo);
  });

  it('creates and retrieves a user by ID', async () => {
    const created = await userService.createUser({
      id: 'usr_test',
      name: 'John Doe',
      email: 'john@example.com',
    });

    expect(created.id).toBe('usr_test');
    expect(created.name).toBe('John Doe');

    const fetched = await userService.getUserById('usr_test');
    expect(fetched.name).toBe('John Doe');
  });

  it('throws NotFoundError for non-existent user', async () => {
    await expect(userService.getUserById('missing_id')).rejects.toThrow(NotFoundError);
  });

  it('ensures user exists without duplicating existing one', async () => {
    const first = await userService.ensureUserExists('u123', 'Alice');
    expect(first.id).toBe('u123');

    const second = await userService.ensureUserExists('u123', 'Alice Updated');
    expect(second.id).toBe('u123');
    expect(second.name).toBe('Alice'); // should remain original
  });
});
