import request from 'supertest';
import { createApp } from '../../src/app';
import { InMemoryUserRepository } from '../../src/repositories/in-memory/in-memory-user.repository';
import { InMemoryChatRepository } from '../../src/repositories/in-memory/in-memory-chat.repository';
import { InMemoryMessageRepository } from '../../src/repositories/in-memory/in-memory-message.repository';

describe('Chat Backend Integration Tests', () => {
  let app: ReturnType<typeof createApp>;
  let userRepo: InMemoryUserRepository;
  let chatRepo: InMemoryChatRepository;
  let messageRepo: InMemoryMessageRepository;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    chatRepo = new InMemoryChatRepository();
    messageRepo = new InMemoryMessageRepository();

    app = createApp({
      userRepo,
      chatRepo,
      messageRepo,
    });
  });

  describe('1. Create or Get Chat (POST /chat/create)', () => {
    it('creates a new 1:1 chat and returns chatId with 201 Created', async () => {
      const response = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.chatId).toBeDefined();
      expect(response.body.isNew).toBe(true);
      expect(response.body.chat.members).toEqual(expect.arrayContaining(['alice_1', 'bob_2']));
    });

    it('returns the existing chatId with 200 OK when called again with the same users', async () => {
      const firstRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });

      const secondRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'bob_2', userBId: 'alice_1' });

      expect(secondRes.status).toBe(200);
      expect(secondRes.body.success).toBe(true);
      expect(secondRes.body.chatId).toBe(firstRes.body.chatId);
      expect(secondRes.body.isNew).toBe(false);
    });

    it('returns 400 Bad Request when userAId and userBId are identical', async () => {
      const response = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'alice_1' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    it('returns 400 Bad Request when fields are missing', async () => {
      const response = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('2. Send Message (POST /chat/:chatId/message/send)', () => {
    let chatId: string;

    beforeEach(async () => {
      const chatRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });
      chatId = chatRes.body.chatId;
    });

    it('sends a message and stores it with timestamp and auto read receipt', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: 'Hey Bob!' });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message.id).toBeDefined();
      expect(response.body.message.chatId).toBe(chatId);
      expect(response.body.message.senderId).toBe('alice_1');
      expect(response.body.message.text).toBe('Hey Bob!');
      expect(response.body.message.timestamp).toBeDefined();
      expect(response.body.message.readReceipts['alice_1']).toBeDefined();
    });

    it('returns 403 Forbidden when sender is not a member of the chat', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'charlie_3', text: 'Intruder' });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 404 Not Found when chat does not exist', async () => {
      const response = await request(app)
        .post('/chat/non_existent_id/message/send')
        .send({ senderId: 'alice_1', text: 'Hello' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 400 Bad Request when message text is empty', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('3. Get Messages (GET /chat/:chatId/messages?limit=50)', () => {
    let chatId: string;

    beforeEach(async () => {
      const chatRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });
      chatId = chatRes.body.chatId;

      await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: 'Message 1' });
      await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'bob_2', text: 'Message 2' });
      await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: 'Message 3' });
    });

    it('returns messages ordered by timestamp', async () => {
      const response = await request(app)
        .get(`/chat/${chatId}/messages?limit=50`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.chatId).toBe(chatId);
      expect(response.body.count).toBe(3);
      expect(response.body.messages).toHaveLength(3);
      expect(response.body.messages[0].text).toBe('Message 1');
      expect(response.body.messages[1].text).toBe('Message 2');
      expect(response.body.messages[2].text).toBe('Message 3');
    });

    it('respects limit query parameter', async () => {
      const response = await request(app)
        .get(`/chat/${chatId}/messages?limit=2`);

      expect(response.status).toBe(200);
      expect(response.body.count).toBe(2);
      expect(response.body.messages).toHaveLength(2);
      expect(response.body.messages[0].text).toBe('Message 1');
      expect(response.body.messages[1].text).toBe('Message 2');
    });
  });

  describe('4. Mark Message Read (POST /chat/:chatId/message/:messageId/read)', () => {
    let chatId: string;
    let messageId: string;

    beforeEach(async () => {
      const chatRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });
      chatId = chatRes.body.chatId;

      const msgRes = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: 'Important notice' });
      messageId = msgRes.body.message.id;
    });

    it('marks the message as read by the recipient', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/${messageId}/read`)
        .send({ userId: 'bob_2' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.messageId).toBe(messageId);
      expect(response.body.userId).toBe('bob_2');
      expect(response.body.readAt).toBeDefined();

      // Verify read receipt is stored in message
      const msgListRes = await request(app).get(`/chat/${chatId}/messages`);
      const msg = msgListRes.body.messages.find((m: any) => m.id === messageId);
      expect(msg.readReceipts['bob_2']).toBe(response.body.readAt);
    });

    it('returns 403 Forbidden if a non-member tries to mark read', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/${messageId}/read`)
        .send({ userId: 'charlie_3' });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('returns 404 Not Found for non-existent message', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/message/unknown_message/read`)
        .send({ userId: 'bob_2' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('5. Update Last Seen Message (POST /chat/:chatId/lastseen)', () => {
    let chatId: string;
    let messageId: string;

    beforeEach(async () => {
      const chatRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'alice_1', userBId: 'bob_2' });
      chatId = chatRes.body.chatId;

      const msgRes = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'alice_1', text: 'Check this out' });
      messageId = msgRes.body.message.id;
    });

    it('updates last seen message per user in Firestore', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/lastseen`)
        .send({ userId: 'bob_2', messageId });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.lastSeen.userId).toBe('bob_2');
      expect(response.body.lastSeen.messageId).toBe(messageId);
      expect(response.body.lastSeen.updatedAt).toBeDefined();

      // Verify last seen endpoint retrieves it
      const lastSeenRes = await request(app).get(`/chat/${chatId}/lastseen`);
      expect(lastSeenRes.status).toBe(200);
      expect(lastSeenRes.body.lastSeen['bob_2'].messageId).toBe(messageId);
    });

    it('returns 403 Forbidden if user is not in the chat', async () => {
      const response = await request(app)
        .post(`/chat/${chatId}/lastseen`)
        .send({ userId: 'charlie_3', messageId });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('6. List User Chats (GET /user/:userId/chats)', () => {
    it('returns list of chats with member IDs from relational DB', async () => {
      // Create user
      await request(app).post('/user').send({ id: 'user_u1', name: 'User 1' });
      await request(app).post('/user').send({ id: 'user_u2', name: 'User 2' });
      await request(app).post('/user').send({ id: 'user_u3', name: 'User 3' });

      // Create two chats for user_u1
      const chat1 = await request(app)
        .post('/chat/create')
        .send({ userAId: 'user_u1', userBId: 'user_u2' });
      const chat2 = await request(app)
        .post('/chat/create')
        .send({ userAId: 'user_u1', userBId: 'user_u3' });

      const response = await request(app).get('/user/user_u1/chats');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.userId).toBe('user_u1');
      expect(response.body.chats).toHaveLength(2);

      const chatIds = response.body.chats.map((c: any) => c.chatId);
      expect(chatIds).toContain(chat1.body.chatId);
      expect(chatIds).toContain(chat2.body.chatId);

      // Verify member IDs are present
      const firstChat = response.body.chats.find((c: any) => c.chatId === chat1.body.chatId);
      expect(firstChat.members).toEqual(expect.arrayContaining(['user_u1', 'user_u2']));
    });

    it('returns 404 Not Found for non-existent user', async () => {
      const response = await request(app).get('/user/ghost_user/chats');
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Bonus Features: Group Chats and Message Edit/Delete', () => {
    it('creates and manages a group chat', async () => {
      const createGroupRes = await request(app)
        .post('/chat/group/create')
        .send({
          name: 'Squad Alpha',
          creatorId: 'leader_1',
          memberIds: ['member_2', 'member_3'],
        });

      expect(createGroupRes.status).toBe(201);
      const groupId = createGroupRes.body.chatId;

      // Add member
      const addRes = await request(app)
        .post(`/chat/${groupId}/members/add`)
        .send({ userId: 'leader_1', newMemberId: 'member_4' });
      expect(addRes.status).toBe(200);

      // Verify group has 4 members
      const chatRes = await request(app).get(`/chat/${groupId}`);
      expect(chatRes.body.chat.members).toHaveLength(4);

      // Remove member
      const removeRes = await request(app)
        .post(`/chat/${groupId}/members/remove`)
        .send({ userId: 'leader_1', memberIdToRemove: 'member_4' });
      expect(removeRes.status).toBe(200);

      const afterRemoveRes = await request(app).get(`/chat/${groupId}`);
      expect(afterRemoveRes.body.chat.members).toHaveLength(3);
    });

    it('allows sender to edit and delete messages', async () => {
      const chatRes = await request(app)
        .post('/chat/create')
        .send({ userAId: 'user_x', userBId: 'user_y' });
      const chatId = chatRes.body.chatId;

      const sendRes = await request(app)
        .post(`/chat/${chatId}/message/send`)
        .send({ senderId: 'user_x', text: 'Typo here' });
      const messageId = sendRes.body.message.id;

      // Edit
      const editRes = await request(app)
        .put(`/chat/${chatId}/message/${messageId}`)
        .send({ senderId: 'user_x', text: 'Typo fixed!' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.message.text).toBe('Typo fixed!');

      // Delete
      const deleteRes = await request(app)
        .delete(`/chat/${chatId}/message/${messageId}`)
        .send({ senderId: 'user_x' });
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);

      const msgList = await request(app).get(`/chat/${chatId}/messages`);
      expect(msgList.body.messages[0].isDeleted).toBe(true);
      expect(msgList.body.messages[0].text).toBe('This message was deleted');
    });
  });
});
