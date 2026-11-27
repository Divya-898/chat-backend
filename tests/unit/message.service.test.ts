import { InMemoryUserRepository } from '../../src/repositories/in-memory/in-memory-user.repository';
import { InMemoryChatRepository } from '../../src/repositories/in-memory/in-memory-chat.repository';
import { InMemoryMessageRepository } from '../../src/repositories/in-memory/in-memory-message.repository';
import { MessageService } from '../../src/services/message.service';
import { ForbiddenError, NotFoundError } from '../../src/errors/AppError';

describe('MessageService Unit Tests', () => {
  let userRepo: InMemoryUserRepository;
  let chatRepo: InMemoryChatRepository;
  let messageRepo: InMemoryMessageRepository;
  let messageService: MessageService;
  let chatId: string;

  beforeEach(async () => {
    userRepo = new InMemoryUserRepository();
    chatRepo = new InMemoryChatRepository();
    messageRepo = new InMemoryMessageRepository();
    messageService = new MessageService(chatRepo, messageRepo);

    await userRepo.create({ id: 'user1', name: 'User 1' });
    await userRepo.create({ id: 'user2', name: 'User 2' });
    await userRepo.create({ id: 'outsider', name: 'Outsider' });

    const chat = await chatRepo.createDirectChat('user1', 'user2');
    chatId = chat.id;
  });

  describe('sendMessage', () => {
    it('stores message with timestamp in repository', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Hello user 2');

      expect(msg.id).toBeDefined();
      expect(msg.chatId).toBe(chatId);
      expect(msg.senderId).toBe('user1');
      expect(msg.text).toBe('Hello user 2');
      expect(msg.timestamp).toBeDefined();
      expect(msg.readReceipts['user1']).toBeDefined();
    });

    it('throws ForbiddenError if sender is not a member of the chat', async () => {
      await expect(messageService.sendMessage(chatId, 'outsider', 'Spam')).rejects.toThrow(ForbiddenError);
    });

    it('throws NotFoundError if chat does not exist', async () => {
      await expect(messageService.sendMessage('fake_chat_id', 'user1', 'Hello')).rejects.toThrow(NotFoundError);
    });
  });

  describe('getMessages', () => {
    it('returns messages ordered by timestamp', async () => {
      await messageService.sendMessage(chatId, 'user1', 'First message');
      await messageService.sendMessage(chatId, 'user2', 'Second message');
      await messageService.sendMessage(chatId, 'user1', 'Third message');

      const result = await messageService.getMessages(chatId, { limit: 50, order: 'asc' });

      expect(result.count).toBe(3);
      expect(result.messages[0].text).toBe('First message');
      expect(result.messages[1].text).toBe('Second message');
      expect(result.messages[2].text).toBe('Third message');
    });

    it('respects limit parameter', async () => {
      for (let i = 1; i <= 5; i++) {
        await messageService.sendMessage(chatId, 'user1', `Message ${i}`);
      }

      const result = await messageService.getMessages(chatId, { limit: 2, order: 'asc' });
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].text).toBe('Message 1');
      expect(result.messages[1].text).toBe('Message 2');
    });
  });

  describe('markMessageRead', () => {
    it('updates read receipt in repository', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Read me!');
      const res = await messageService.markMessageRead(chatId, msg.id, 'user2');

      expect(res.success).toBe(true);
      expect(res.messageId).toBe(msg.id);
      expect(res.userId).toBe('user2');
      expect(res.readAt).toBeDefined();

      const messages = await messageService.getMessages(chatId, { limit: 10, order: 'asc' });
      expect(messages.messages[0].readReceipts['user2']).toBe(res.readAt);
    });

    it('throws ForbiddenError if reader is not a member', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Test');
      await expect(messageService.markMessageRead(chatId, msg.id, 'outsider')).rejects.toThrow(ForbiddenError);
    });
  });

  describe('updateLastSeen', () => {
    it('updates last seen message per user', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Last seen test');
      const res = await messageService.updateLastSeen(chatId, 'user2', msg.id);

      expect(res.success).toBe(true);
      expect(res.lastSeen.userId).toBe('user2');
      expect(res.lastSeen.messageId).toBe(msg.id);

      const metadata = await messageService.getLastSeen(chatId);
      expect(metadata.lastSeen['user2'].messageId).toBe(msg.id);
    });
  });

  describe('Message Edit & Delete (Bonus)', () => {
    it('allows sender to edit their message', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Original');
      const edited = await messageService.editMessage(chatId, msg.id, 'user1', 'Edited text');

      expect(edited.text).toBe('Edited text');
      expect(edited.editedAt).toBeDefined();
    });

    it('prevents non-sender from editing message', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'Original');
      await expect(messageService.editMessage(chatId, msg.id, 'user2', 'Hacked')).rejects.toThrow(ForbiddenError);
    });

    it('soft deletes message', async () => {
      const msg = await messageService.sendMessage(chatId, 'user1', 'To delete');
      const res = await messageService.deleteMessage(chatId, msg.id, 'user1');

      expect(res.success).toBe(true);
      const messages = await messageService.getMessages(chatId, { limit: 10, order: 'asc' });
      expect(messages.messages[0].isDeleted).toBe(true);
      expect(messages.messages[0].text).toBe('This message was deleted');
    });
  });
});
