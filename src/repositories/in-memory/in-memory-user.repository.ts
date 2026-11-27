import { IUserRepository } from '../interfaces';
import { User } from '../../types/models';
import crypto from 'crypto';

export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, User> = new Map();

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  async create(data: { id?: string; name: string; email?: string | null }): Promise<User> {
    const id = data.id || crypto.randomUUID();
    const now = new Date();
    const user: User = {
      id,
      name: data.name,
      email: data.email ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(id, user);
    return user;
  }

  async findManyByIds(ids: string[]): Promise<User[]> {
    return ids.map(id => this.users.get(id)).filter((u): u is User => u !== undefined);
  }

  // Helper for testing
  clear(): void {
    this.users.clear();
  }
}
