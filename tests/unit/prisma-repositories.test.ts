import { PrismaChatRepository } from '../../src/repositories/prisma/prisma-chat.repository';
import { PrismaUserRepository } from '../../src/repositories/prisma/prisma-user.repository';

describe('Prisma Repositories Unit Tests (Mocked Prisma Client)', () => {
  let mockPrisma: any;
  let chatRepo: PrismaChatRepository;
  let userRepo: PrismaUserRepository;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn().mockImplementation(({ where }: any) => {
          if (where.id === 'user_1') return { id: 'user_1', name: 'User One', email: 'user1@example.com' };
          return null;
        }),
        create: jest.fn().mockImplementation(({ data }: any) => ({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        })),
        findMany: jest.fn().mockImplementation(({ where }: any) => {
          return where.id.in.map((id: string) => ({ id, name: `User_${id}` }));
        }),
      },
      chat: {
        findFirst: jest.fn().mockImplementation(({ where }: any) => {
          if (where.type === 'DIRECT') {
            return {
              id: 'chat_direct_1',
              type: 'DIRECT',
              members: [{ userId: 'user_1' }, { userId: 'user_2' }],
            };
          }
          return null;
        }),
        create: jest.fn().mockImplementation(({ data }: any) => ({
          id: 'chat_created_1',
          type: data.type,
          name: data.name ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
          members: (data.members?.create || []).map((m: any, idx: number) => ({
            id: `member_${idx}`,
            userId: m.userId,
            role: m.role,
          })),
        })),
        findUnique: jest.fn().mockImplementation(({ where }: any) => {
          if (where.id === 'chat_1') {
            return {
              id: 'chat_1',
              type: 'DIRECT',
              members: [{ userId: 'u1' }, { userId: 'u2' }],
            };
          }
          return null;
        }),
        findMany: jest.fn().mockImplementation(() => [
          {
            id: 'chat_1',
            type: 'DIRECT',
            members: [{ userId: 'user_1' }, { userId: 'user_2' }],
            updatedAt: new Date(),
          },
        ]),
      },
      chatMember: {
        findUnique: jest.fn().mockImplementation(({ where }: any) => {
          if (where.chatId_userId.userId === 'user_1') {
            return { id: 'm1', chatId: where.chatId_userId.chatId, userId: 'user_1', role: 'MEMBER' };
          }
          return null;
        }),
        upsert: jest.fn().mockImplementation(({ create }: any) => ({
          id: 'm_new',
          ...create,
        })),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    chatRepo = new PrismaChatRepository(mockPrisma as any);
    userRepo = new PrismaUserRepository(mockPrisma as any);
  });

  it('user repository findById and create', async () => {
    const user = await userRepo.findById('user_1');
    expect(user?.name).toBe('User One');

    const created = await userRepo.create({ id: 'u_new', name: 'New User' });
    expect(created.name).toBe('New User');

    const users = await userRepo.findManyByIds(['a', 'b']);
    expect(users).toHaveLength(2);
  });

  it('chat repository findDirectChat and createDirectChat', async () => {
    const chat = await chatRepo.findDirectChat('user_1', 'user_2');
    expect(chat?.id).toBe('chat_direct_1');

    const created = await chatRepo.createDirectChat('user_a', 'user_b');
    expect(created.id).toBe('chat_created_1');
    expect(created.type).toBe('DIRECT');
  });

  it('chat repository group chat and membership checks', async () => {
    const group = await chatRepo.createGroupChat('Team', 'u1', ['u2', 'u3']);
    expect(group.name).toBe('Team');
    expect(group.type).toBe('GROUP');

    const isMember = await chatRepo.isMember('chat_1', 'user_1');
    expect(isMember).toBe(true);

    const isNotMember = await chatRepo.isMember('chat_1', 'intruder');
    expect(isNotMember).toBe(false);

    const removed = await chatRepo.removeMember('chat_1', 'u2');
    expect(removed).toBe(true);
  });
});
