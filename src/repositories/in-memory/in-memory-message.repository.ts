import { GetMessagesOptions, IMessageRepository } from '../interfaces';
import { LastSeenRecord, Message } from '../../types/models';
import crypto from 'crypto';

export class InMemoryMessageRepository implements IMessageRepository {
  private messagesByChat: Map<string, Message[]> = new Map();
  private lastSeenByChat: Map<string, Record<string, LastSeenRecord>> = new Map();

  async saveMessage(chatId: string, data: {
    id?: string;
    senderId: string;
    text: string;
    timestamp: string;
    readReceipts?: Record<string, string>;
  }): Promise<Message> {
    const id = data.id || crypto.randomUUID();
    const readReceipts: Record<string, string> = data.readReceipts || {
      [data.senderId]: data.timestamp,
    };

    const message: Message = {
      id,
      chatId,
      senderId: data.senderId,
      text: data.text,
      timestamp: data.timestamp,
      readReceipts,
      isDeleted: false,
      editedAt: null,
      createdAt: data.timestamp,
    };

    const messages = this.messagesByChat.get(chatId) || [];
    messages.push(message);
    this.messagesByChat.set(chatId, messages);

    return message;
  }

  async getMessages(chatId: string, options: GetMessagesOptions): Promise<Message[]> {
    let messages = [...(this.messagesByChat.get(chatId) || [])];

    // Filter by timestamp pagination
    if (options.before) {
      const beforeTime = new Date(options.before).getTime();
      messages = messages.filter(m => new Date(m.timestamp).getTime() < beforeTime);
    }
    if (options.after) {
      const afterTime = new Date(options.after).getTime();
      messages = messages.filter(m => new Date(m.timestamp).getTime() > afterTime);
    }

    // Sort order (default asc by timestamp)
    const isAsc = options.order !== 'desc';
    messages.sort((a, b) => {
      const tA = new Date(a.timestamp).getTime();
      const tB = new Date(b.timestamp).getTime();
      return isAsc ? tA - tB : tB - tA;
    });

    if (options.limit && options.limit > 0) {
      messages = messages.slice(0, options.limit);
    }

    return messages;
  }

  async getMessageById(chatId: string, messageId: string): Promise<Message | null> {
    const messages = this.messagesByChat.get(chatId) || [];
    return messages.find(m => m.id === messageId) || null;
  }

  async markMessageRead(chatId: string, messageId: string, userId: string, timestamp: string): Promise<void> {
    const messages = this.messagesByChat.get(chatId) || [];
    const message = messages.find(m => m.id === messageId);
    if (!message) return;

    if (!message.readReceipts) {
      message.readReceipts = {};
    }
    message.readReceipts[userId] = timestamp;
  }

  async updateLastSeen(chatId: string, userId: string, messageId: string, timestamp: string): Promise<LastSeenRecord> {
    const chatLastSeen = this.lastSeenByChat.get(chatId) || {};
    const record: LastSeenRecord = {
      userId,
      messageId,
      updatedAt: timestamp,
    };
    chatLastSeen[userId] = record;
    this.lastSeenByChat.set(chatId, chatLastSeen);
    return record;
  }

  async getLastSeen(chatId: string): Promise<Record<string, LastSeenRecord>> {
    return this.lastSeenByChat.get(chatId) || {};
  }

  async editMessage(chatId: string, messageId: string, text: string, editedAt: string): Promise<Message | null> {
    const messages = this.messagesByChat.get(chatId) || [];
    const message = messages.find(m => m.id === messageId);
    if (!message) return null;

    message.text = text;
    message.editedAt = editedAt;
    return message;
  }

  async deleteMessage(chatId: string, messageId: string): Promise<boolean> {
    const messages = this.messagesByChat.get(chatId) || [];
    const message = messages.find(m => m.id === messageId);
    if (!message) return false;

    message.isDeleted = true;
    message.text = 'This message was deleted';
    return true;
  }

  // Helper for testing
  clear(): void {
    this.messagesByChat.clear();
    this.lastSeenByChat.clear();
  }
}
