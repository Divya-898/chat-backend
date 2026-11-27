import { IChatRepository } from '../interfaces';
import { Chat, ChatMember, MemberRole } from '../../types/models';
import crypto from 'crypto';

export class InMemoryChatRepository implements IChatRepository {
  private chats: Map<string, Chat> = new Map();

  async findDirectChat(userAId: string, userBId: string): Promise<Chat | null> {
    for (const chat of this.chats.values()) {
      if (chat.type !== 'DIRECT') continue;
      const memberUserIds = chat.members.map(m => m.userId);
      if (
        memberUserIds.length === 2 &&
        memberUserIds.includes(userAId) &&
        memberUserIds.includes(userBId)
      ) {
        return chat;
      }
    }
    return null;
  }

  async createDirectChat(userAId: string, userBId: string): Promise<Chat> {
    const chatId = crypto.randomUUID();
    const now = new Date();
    const members: ChatMember[] = [
      {
        id: crypto.randomUUID(),
        chatId,
        userId: userAId,
        role: 'MEMBER',
        joinedAt: now,
      },
      {
        id: crypto.randomUUID(),
        chatId,
        userId: userBId,
        role: 'MEMBER',
        joinedAt: now,
      },
    ];

    const chat: Chat = {
      id: chatId,
      type: 'DIRECT',
      name: null,
      createdAt: now,
      updatedAt: now,
      members,
    };

    this.chats.set(chatId, chat);
    return chat;
  }

  async createGroupChat(name: string, creatorId: string, memberIds: string[]): Promise<Chat> {
    const chatId = crypto.randomUUID();
    const now = new Date();
    const uniqueUserIds = Array.from(new Set([creatorId, ...memberIds]));

    const members: ChatMember[] = uniqueUserIds.map(userId => ({
      id: crypto.randomUUID(),
      chatId,
      userId,
      role: userId === creatorId ? 'ADMIN' : 'MEMBER',
      joinedAt: now,
    }));

    const chat: Chat = {
      id: chatId,
      type: 'GROUP',
      name,
      createdAt: now,
      updatedAt: now,
      members,
    };

    this.chats.set(chatId, chat);
    return chat;
  }

  async findById(chatId: string): Promise<Chat | null> {
    return this.chats.get(chatId) || null;
  }

  async findUserChats(userId: string): Promise<Chat[]> {
    const userChats: Chat[] = [];
    for (const chat of this.chats.values()) {
      if (chat.members.some(m => m.userId === userId)) {
        userChats.push(chat);
      }
    }
    return userChats.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async isMember(chatId: string, userId: string): Promise<boolean> {
    const chat = this.chats.get(chatId);
    if (!chat) return false;
    return chat.members.some(m => m.userId === userId);
  }

  async addMember(chatId: string, userId: string, role: MemberRole = 'MEMBER'): Promise<ChatMember> {
    const chat = this.chats.get(chatId);
    if (!chat) throw new Error(`Chat ${chatId} not found`);

    const existing = chat.members.find(m => m.userId === userId);
    if (existing) return existing;

    const newMember: ChatMember = {
      id: crypto.randomUUID(),
      chatId,
      userId,
      role,
      joinedAt: new Date(),
    };

    chat.members.push(newMember);
    chat.updatedAt = new Date();
    return newMember;
  }

  async removeMember(chatId: string, userId: string): Promise<boolean> {
    const chat = this.chats.get(chatId);
    if (!chat) return false;

    const initialLength = chat.members.length;
    chat.members = chat.members.filter(m => m.userId !== userId);
    if (chat.members.length !== initialLength) {
      chat.updatedAt = new Date();
      return true;
    }
    return false;
  }

  // Helper for testing
  clear(): void {
    this.chats.clear();
  }
}
