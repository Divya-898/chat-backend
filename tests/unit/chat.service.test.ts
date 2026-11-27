import { InMemoryUserRepository } from '../../src/repositories/in-memory/in-memory-user.repository';
import { InMemoryChatRepository } from '../../src/repositories/in-memory/in-memory-chat.repository';
import { InMemoryMessageRepository } from '../../src/repositories/in-memory/in-memory-message.repository';
import { ChatService } from '../../src/services/chat.service';
import { BadRequestError, NotFoundError } from '../../src/errors/AppError';

describe('ChatService Unit Tests', () => {
  let userRepo: InMemoryUserRepository;
  let chatRepo: InMemoryChatRepository;
  let messageRepo: InMemoryMessageRepository;
  let chatService: ChatService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    chatRepo = new InMemoryChatRepository();
    messageRepo = new InMemoryMessageRepository();
    chatService = new ChatService(chatRepo, userRepo, messageRepo);
  });

  describe('createOrGetDirectChat', () => {
    it('creates a new 1:1 chat between two distinct users', async () => {
      const result = await chatService.createOrGetDirectChat('user1', 'user2');

      expect(result.chatId).toBeDefined();
      expect(result.isNew).toBe(true);
      expect(result.chat.members).toHaveLength(2);
      expect(result.chat.members.map(m => m.userId)).toEqual(expect.arrayContaining(['user1', 'user2']));
    });

    it('returns the existing chatId when chat already exists (idempotent)', async () => {
      const first = await chatService.createOrGetDirectChat('user1', 'user2');
      const second = await chatService.createOrGetDirectChat('user1', 'user2');

      expect(second.chatId).toBe(first.chatId);
      expect(second.isNew).toBe(false);
    });

    it('returns the same chat regardless of order (user1, user2 vs user2, user1)', async () => {
      const first = await chatService.createOrGetDirectChat('userA', 'userB');
      const second = await chatService.createOrGetDirectChat('userB', 'userA');

      expect(second.chatId).toBe(first.chatId);
      expect(second.isNew).toBe(false);
    });

    it('throws BadRequestError if userAId and userBId are identical', async () => {
      await expect(chatService.createOrGetDirectChat('user1', 'user1')).rejects.toThrow(BadRequestError);
    });
  });

  describe('getUserChats', () => {
    it('lists chats with member IDs from relational repository', async () => {
      const chat1 = await chatService.createOrGetDirectChat('userA', 'userB');
      const chat2 = await chatService.createOrGetDirectChat('userA', 'userC');

      const userAChats = await chatService.getUserChats('userA');
      expect(userAChats).toHaveLength(2);
      expect(userAChats.map(c => c.chatId)).toEqual(expect.arrayContaining([chat1.chatId, chat2.chatId]));

      const userBChats = await chatService.getUserChats('userB');
      expect(userBChats).toHaveLength(1);
      expect(userBChats[0].chatId).toBe(chat1.chatId);
      expect(userBChats[0].members).toEqual(expect.arrayContaining(['userA', 'userB']));
    });

    it('throws NotFoundError when user does not exist', async () => {
      await expect(chatService.getUserChats('non_existent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('Group Chat Management (Bonus)', () => {
    it('creates a group chat with creator as ADMIN and others as MEMBER', async () => {
      const group = await chatService.createGroupChat('Design Team', 'creator1', ['member1', 'member2']);

      expect(group.id).toBeDefined();
      expect(group.type).toBe('GROUP');
      expect(group.name).toBe('Design Team');
      expect(group.members).toHaveLength(3);

      const creatorMember = group.members.find(m => m.userId === 'creator1');
      expect(creatorMember?.role).toBe('ADMIN');
    });

    it('allows a member to add a new member to group chat', async () => {
      const group = await chatService.createGroupChat('Tech', 'admin1', ['user2']);
      const newMember = await chatService.addMember(group.id, 'admin1', 'user3');

      expect(newMember.userId).toBe('user3');
      const updated = await chatService.getChatById(group.id);
      expect(updated.members).toHaveLength(3);
    });

    it('allows removing a member from group chat', async () => {
      const group = await chatService.createGroupChat('Tech', 'admin1', ['user2', 'user3']);
      const removed = await chatService.removeMember(group.id, 'admin1', 'user3');

      expect(removed).toBe(true);
      const updated = await chatService.getChatById(group.id);
      expect(updated.members).toHaveLength(2);
    });
  });
});
