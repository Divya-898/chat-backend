import { PrismaClient } from '@prisma/client';
import { IChatRepository } from '../interfaces';
import { Chat, ChatMember, MemberRole } from '../../types/models';
import { getPrismaClient } from '../../config/database';

export class PrismaChatRepository implements IChatRepository {
  private prisma: PrismaClient;

  constructor(prisma?: PrismaClient) {
    this.prisma = prisma || getPrismaClient();
  }

  async findDirectChat(userAId: string, userBId: string): Promise<Chat | null> {
    const chat = await this.prisma.chat.findFirst({
      where: {
        type: 'DIRECT',
        AND: [
          { members: { some: { userId: userAId } } },
          { members: { some: { userId: userBId } } },
        ],
      },
      include: {
        members: true,
      },
    });

    if (!chat) return null;
    return chat as Chat;
  }

  async createDirectChat(userAId: string, userBId: string): Promise<Chat> {
    const chat = await this.prisma.chat.create({
      data: {
        type: 'DIRECT',
        members: {
          create: [
            { userId: userAId, role: 'MEMBER' },
            { userId: userBId, role: 'MEMBER' },
          ],
        },
      },
      include: {
        members: true,
      },
    });

    return chat as Chat;
  }

  async createGroupChat(name: string, creatorId: string, memberIds: string[]): Promise<Chat> {
    const uniqueUserIds = Array.from(new Set([creatorId, ...memberIds]));

    const chat = await this.prisma.chat.create({
      data: {
        type: 'GROUP',
        name,
        members: {
          create: uniqueUserIds.map(userId => ({
            userId,
            role: userId === creatorId ? 'ADMIN' : 'MEMBER',
          })),
        },
      },
      include: {
        members: true,
      },
    });

    return chat as Chat;
  }

  async findById(chatId: string): Promise<Chat | null> {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        members: true,
      },
    });

    if (!chat) return null;
    return chat as Chat;
  }

  async findUserChats(userId: string): Promise<Chat[]> {
    const chats = await this.prisma.chat.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        members: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return chats as Chat[];
  }

  async isMember(chatId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
    });

    return !!member;
  }

  async addMember(chatId: string, userId: string, role: MemberRole = 'MEMBER'): Promise<ChatMember> {
    const member = await this.prisma.chatMember.upsert({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
      update: {},
      create: {
        chatId,
        userId,
        role,
      },
    });

    return member as ChatMember;
  }

  async removeMember(chatId: string, userId: string): Promise<boolean> {
    const res = await this.prisma.chatMember.deleteMany({
      where: {
        chatId,
        userId,
      },
    });

    return res.count > 0;
  }
}
