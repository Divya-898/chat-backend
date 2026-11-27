import { Chat, ChatMember, LastSeenRecord, MemberRole, Message, User } from '../types/models';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: { id?: string; name: string; email?: string | null }): Promise<User>;
  findManyByIds(ids: string[]): Promise<User[]>;
}

export interface IChatRepository {
  findDirectChat(userAId: string, userBId: string): Promise<Chat | null>;
  createDirectChat(userAId: string, userBId: string): Promise<Chat>;
  createGroupChat(name: string, creatorId: string, memberIds: string[]): Promise<Chat>;
  findById(chatId: string): Promise<Chat | null>;
  findUserChats(userId: string): Promise<Chat[]>;
  isMember(chatId: string, userId: string): Promise<boolean>;
  addMember(chatId: string, userId: string, role?: MemberRole): Promise<ChatMember>;
  removeMember(chatId: string, userId: string): Promise<boolean>;
}

export interface GetMessagesOptions {
  limit: number;
  before?: string;
  after?: string;
  order?: 'asc' | 'desc';
}

export interface IMessageRepository {
  saveMessage(chatId: string, message: {
    id?: string;
    senderId: string;
    text: string;
    timestamp: string;
    readReceipts?: Record<string, string>;
  }): Promise<Message>;
  getMessages(chatId: string, options: GetMessagesOptions): Promise<Message[]>;
  getMessageById(chatId: string, messageId: string): Promise<Message | null>;
  markMessageRead(chatId: string, messageId: string, userId: string, timestamp: string): Promise<void>;
  updateLastSeen(chatId: string, userId: string, messageId: string, timestamp: string): Promise<LastSeenRecord>;
  getLastSeen(chatId: string): Promise<Record<string, LastSeenRecord>>;
  editMessage(chatId: string, messageId: string, text: string, editedAt: string): Promise<Message | null>;
  deleteMessage(chatId: string, messageId: string): Promise<boolean>;
}
