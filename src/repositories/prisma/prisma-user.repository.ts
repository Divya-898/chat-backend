import { PrismaClient } from '@prisma/client';
import { IUserRepository } from '../interfaces';
import { User } from '../../types/models';
import { getPrismaClient } from '../../config/database';

export class PrismaUserRepository implements IUserRepository {
  private prisma: PrismaClient;

  constructor(prisma?: PrismaClient) {
    this.prisma = prisma || getPrismaClient();
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async create(data: { id?: string; name: string; email?: string | null }): Promise<User> {
    return this.prisma.user.create({
      data: {
        id: data.id,
        name: data.name,
        email: data.email ?? null,
      },
    });
  }

  async findManyByIds(ids: string[]): Promise<User[]> {
    return this.prisma.user.findMany({
      where: {
        id: { in: ids },
      },
    });
  }
}
