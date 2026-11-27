import { IUserRepository } from '../repositories/interfaces';
import { User } from '../types/models';
import { NotFoundError } from '../errors/AppError';

export class UserService {
  constructor(private userRepo: IUserRepository) {}

  async getUserById(id: string): Promise<User> {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundError(`User with id '${id}' not found`);
    }
    return user;
  }

  async ensureUserExists(id: string, name?: string): Promise<User> {
    const existing = await this.userRepo.findById(id);
    if (existing) return existing;

    return this.userRepo.create({
      id,
      name: name || `User_${id.substring(0, 8)}`,
    });
  }

  async createUser(data: { id?: string; name: string; email?: string }): Promise<User> {
    return this.userRepo.create(data);
  }
}
