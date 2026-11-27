import { IChatRepository, IMessageRepository, IUserRepository } from '../repositories/interfaces';
import { Chat, ChatMember, UserChatSummary } from '../types/models';
import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';

export class ChatService {
  constructor(
    private chatRepo: IChatRepository,
    private userRepo: IUserRepository,
    private messageRepo: IMessageRepository
  ) {}

  /**
   * 1. Create or Get Chat
   * POST /chat/create
   * Input: userAId, userBId
   * Output: chatId
   * Idempotently finds an existing 1:1 chat between userA and userB, or creates a new one.
   */
  async createOrGetDirectChat(userAId: string, userBId: string): Promise<{ chatId: string; isNew: boolean; chat: Chat }> {
    if (userAId === userBId) {
      throw new BadRequestError('userAId and userBId must be distinct users');
    }

    // Ensure users exist in the relational database
    await Promise.all([
      this.ensureUser(userAId),
      this.ensureUser(userBId),
    ]);

    // Check if 1:1 chat already exists
    const existingChat = await this.chatRepo.findDirectChat(userAId, userBId);
    if (existingChat) {
      return {
        chatId: existingChat.id,
        isNew: false,
        chat: existingChat,
      };
    }

    // Create new direct chat
    const newChat = await this.chatRepo.createDirectChat(userAId, userBId);
    return {
      chatId: newChat.id,
      isNew: true,
      chat: newChat,
    };
  }

  /**
   * Bonus: Group Chat Creation
   */
  async createGroupChat(name: string, creatorId: string, memberIds: string[]): Promise<Chat> {
    const allUserIds = Array.from(new Set([creatorId, ...memberIds]));
    await Promise.all(allUserIds.map(uid => this.ensureUser(uid)));

    return this.chatRepo.createGroupChat(name, creatorId, memberIds);
  }

  /**
   * Get chat by ID
   */
  async getChatById(chatId: string): Promise<Chat> {
    const chat = await this.chatRepo.findById(chatId);
    if (!chat) {
      throw new NotFoundError(`Chat with id '${chatId}' not found`);
    }
    return chat;
  }

  /**
   * 6. List User Chats
   * GET /user/:userId/chats
   * Output: List of chats with member IDs from relational DB
   */
  async getUserChats(userId: string): Promise<UserChatSummary[]> {
    // Check user existence
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError(`User with id '${userId}' not found`);
    }

    const chats = await this.chatRepo.findUserChats(userId);

    // Enrich chats with member IDs from relational DB and optional last seen info
    const summaries: UserChatSummary[] = await Promise.all(
      chats.map(async chat => {
        const memberIds = chat.members.map(m => m.userId);
        let lastSeen;
        try {
          lastSeen = await this.messageRepo.getLastSeen(chat.id);
        } catch {
          lastSeen = undefined;
        }

        return {
          chatId: chat.id,
          type: chat.type,
          name: chat.name,
          createdAt: chat.createdAt.toISOString(),
          members: memberIds,
          lastSeen,
        };
      })
    );

    return summaries;
  }

  /**
   * Bonus: Add member to chat
   */
  async addMember(chatId: string, requesterId: string, newMemberId: string): Promise<ChatMember> {
    const chat = await this.getChatById(chatId);
    const isRequesterMember = await this.chatRepo.isMember(chatId, requesterId);
    if (!isRequesterMember) {
      throw new ForbiddenError('Only existing chat members can add new members');
    }

    if (chat.type === 'DIRECT') {
      throw new BadRequestError('Cannot add members to a 1:1 direct chat');
    }

    await this.ensureUser(newMemberId);
    return this.chatRepo.addMember(chatId, newMemberId);
  }

  /**
   * Bonus: Remove member from chat
   */
  async removeMember(chatId: string, requesterId: string, memberIdToRemove: string): Promise<boolean> {
    const chat = await this.getChatById(chatId);
    const isRequesterMember = await this.chatRepo.isMember(chatId, requesterId);
    if (!isRequesterMember) {
      throw new ForbiddenError('Only existing chat members can remove members');
    }

    if (chat.type === 'DIRECT') {
      throw new BadRequestError('Cannot remove members from a 1:1 direct chat');
    }

    return this.chatRepo.removeMember(chatId, memberIdToRemove);
  }

  private async ensureUser(userId: string): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      await this.userRepo.create({
        id: userId,
        name: `User_${userId.substring(0, 8)}`,
      });
    }
  }
}
