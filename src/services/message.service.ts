import { IChatRepository, IMessageRepository } from '../repositories/interfaces';
import { LastSeenRecord, Message } from '../types/models';
import { GetMessagesQuery } from '../types/api';
import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';

export class MessageService {
  constructor(
    private chatRepo: IChatRepository,
    private messageRepo: IMessageRepository
  ) {}

  /**
   * 2. Send Message
   * POST /chat/:chatId/message/send
   * Input: senderId, text
   * Store message in Firestore with timestamp
   */
  async sendMessage(chatId: string, senderId: string, text: string): Promise<Message> {
    // Validate chat existence in relational DB
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    // Validate sender is a member of this chat
    const isMember = await this.chatRepo.isMember(chatId, senderId);
    if (!isMember) {
      throw new ForbiddenError(`User '${senderId}' is not a member of chat '${chatId}'`);
    }

    const timestamp = new Date().toISOString();

    const message = await this.messageRepo.saveMessage(chatId, {
      senderId,
      text,
      timestamp,
      readReceipts: {
        [senderId]: timestamp, // Sender automatically marked as read
      },
    });

    // Automatically update sender's last seen to this message
    await this.messageRepo.updateLastSeen(chatId, senderId, message.id, timestamp);

    return message;
  }

  /**
   * 3. Get Messages
   * GET /chat/:chatId/messages?limit=50
   * Output: List of messages ordered by timestamp
   */
  async getMessages(chatId: string, query: GetMessagesQuery): Promise<{ chatId: string; count: number; messages: Message[] }> {
    // Validate chat existence
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    const messages = await this.messageRepo.getMessages(chatId, {
      limit: query.limit,
      before: query.before,
      after: query.after,
      order: query.order,
    });

    return {
      chatId,
      count: messages.length,
      messages,
    };
  }

  /**
   * 4. Mark Message Read
   * POST /chat/:chatId/message/:messageId/read
   * Input: userId
   * Update read receipt in Firestore
   */
  async markMessageRead(chatId: string, messageId: string, userId: string): Promise<{ success: boolean; messageId: string; userId: string; readAt: string }> {
    // Validate chat existence
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    // Validate user is a member
    const isMember = await this.chatRepo.isMember(chatId, userId);
    if (!isMember) {
      throw new ForbiddenError(`User '${userId}' is not a member of chat '${chatId}'`);
    }

    // Validate message existence
    const message = await this.messageRepo.getMessageById(chatId, messageId);
    if (!message) {
      throw new NotFoundError(`Message with id '${messageId}' not found in chat '${chatId}'`);
    }

    const readAt = new Date().toISOString();
    await this.messageRepo.markMessageRead(chatId, messageId, userId, readAt);

    return {
      success: true,
      messageId,
      userId,
      readAt,
    };
  }

  /**
   * 5. Update Last Seen Message
   * POST /chat/:chatId/lastseen
   * Input: userId, messageId
   * Update last seen message per user in Firestore
   */
  async updateLastSeen(chatId: string, userId: string, messageId: string): Promise<{ success: boolean; lastSeen: LastSeenRecord }> {
    // Validate chat existence
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    // Validate user is a member
    const isMember = await this.chatRepo.isMember(chatId, userId);
    if (!isMember) {
      throw new ForbiddenError(`User '${userId}' is not a member of chat '${chatId}'`);
    }

    // Validate message existence
    const message = await this.messageRepo.getMessageById(chatId, messageId);
    if (!message) {
      throw new NotFoundError(`Message with id '${messageId}' not found in chat '${chatId}'`);
    }

    const timestamp = new Date().toISOString();
    const record = await this.messageRepo.updateLastSeen(chatId, userId, messageId, timestamp);

    return {
      success: true,
      lastSeen: record,
    };
  }

  /**
   * Get all last seen records for a chat
   */
  async getLastSeen(chatId: string): Promise<{ chatId: string; lastSeen: Record<string, LastSeenRecord> }> {
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    const lastSeen = await this.messageRepo.getLastSeen(chatId);
    return {
      chatId,
      lastSeen,
    };
  }

  /**
   * Bonus: Edit Message
   */
  async editMessage(chatId: string, messageId: string, senderId: string, newText: string): Promise<Message> {
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    const message = await this.messageRepo.getMessageById(chatId, messageId);
    if (!message) {
      throw new NotFoundError(`Message with id '${messageId}' not found`);
    }

    if (message.senderId !== senderId) {
      throw new ForbiddenError('Only the original sender can edit this message');
    }

    if (message.isDeleted) {
      throw new BadRequestError('Cannot edit a deleted message');
    }

    const editedAt = new Date().toISOString();
    const updated = await this.messageRepo.editMessage(chatId, messageId, newText, editedAt);
    if (!updated) {
      throw new NotFoundError('Failed to update message');
    }
    return updated;
  }

  /**
   * Bonus: Delete Message
   */
  async deleteMessage(chatId: string, messageId: string, senderId: string): Promise<{ success: boolean; messageId: string }> {
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }

    const message = await this.messageRepo.getMessageById(chatId, messageId);
    if (!message) {
      throw new NotFoundError(`Message with id '${messageId}' not found`);
    }

    if (message.senderId !== senderId) {
      throw new ForbiddenError('Only the original sender can delete this message');
    }

    await this.messageRepo.deleteMessage(chatId, messageId);
    return {
      success: true,
      messageId,
    };
  }
}
