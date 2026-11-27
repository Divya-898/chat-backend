import { Router } from 'express';
import { ChatController } from '../controllers/chat.controller';
import { MessageController } from '../controllers/message.controller';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  AddMemberSchema,
  CreateChatSchema,
  CreateGroupChatSchema,
  DeleteMessageSchema,
  EditMessageSchema,
  GetMessagesQuerySchema,
  MarkMessageReadSchema,
  RemoveMemberSchema,
  SendMessageSchema,
  UpdateLastSeenSchema,
} from '../types/api';

export function createChatRoutes(
  chatController: ChatController,
  messageController: MessageController
): Router {
  const router = Router();

  /**
   * 1. Create or Get Chat
   * POST /chat/create
   * Input: userAId, userBId
   * Output: chatId
   */
  router.post('/create', validateBody(CreateChatSchema), chatController.createOrGetChat);

  /**
   * Bonus: Group Chat Creation & Management
   */
  router.post('/group/create', validateBody(CreateGroupChatSchema), chatController.createGroupChat);
  router.post('/:chatId/members/add', validateBody(AddMemberSchema), chatController.addMember);
  router.post('/:chatId/members/remove', validateBody(RemoveMemberSchema), chatController.removeMember);

  /**
   * 2. Send Message
   * POST /chat/:chatId/message/send
   * Input: senderId, text
   * Store message in Firestore with timestamp
   */
  router.post('/:chatId/message/send', validateBody(SendMessageSchema), messageController.sendMessage);

  /**
   * 3. Get Messages
   * GET /chat/:chatId/messages?limit=50
   * Output: List of messages ordered by timestamp
   */
  router.get('/:chatId/messages', validateQuery(GetMessagesQuerySchema), messageController.getMessages);

  /**
   * 4. Mark Message Read
   * POST /chat/:chatId/message/:messageId/read
   * Input: userId
   * Update read receipt in Firestore
   */
  router.post('/:chatId/message/:messageId/read', validateBody(MarkMessageReadSchema), messageController.markMessageRead);

  /**
   * 5. Update Last Seen Message
   * POST /chat/:chatId/lastseen
   * Input: userId, messageId
   * Update last seen message per user in Firestore
   */
  router.post('/:chatId/lastseen', validateBody(UpdateLastSeenSchema), messageController.updateLastSeen);

  /**
   * Bonus/Helper: Get Last Seen Metadata for chat
   * GET /chat/:chatId/lastseen
   */
  router.get('/:chatId/lastseen', messageController.getLastSeen);

  /**
   * Bonus: Message Edit & Delete
   * PUT /chat/:chatId/message/:messageId
   * DELETE /chat/:chatId/message/:messageId
   */
  router.put('/:chatId/message/:messageId', validateBody(EditMessageSchema), messageController.editMessage);
  router.delete('/:chatId/message/:messageId', validateBody(DeleteMessageSchema), messageController.deleteMessage);

  /**
   * Get Chat Details
   * GET /chat/:chatId
   */
  router.get('/:chatId', chatController.getChat);

  return router;
}
