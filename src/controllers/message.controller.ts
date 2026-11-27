import { Request, Response, NextFunction } from 'express';
import { MessageService } from '../services/message.service';
import { GetMessagesQuery } from '../types/api';

export class MessageController {
  constructor(private messageService: MessageService) {}

  /**
   * 2. Send Message
   * POST /chat/:chatId/message/send
   * Input: senderId, text
   * Store message in Firestore with timestamp
   */
  sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { senderId, text } = req.body;

      const message = await this.messageService.sendMessage(chatId, senderId, text);

      res.status(201).json({
        success: true,
        message,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * 3. Get Messages
   * GET /chat/:chatId/messages?limit=50
   * Output: List of messages ordered by timestamp
   */
  getMessages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const query = req.query as unknown as GetMessagesQuery;

      const result = await this.messageService.getMessages(chatId, query);

      res.status(200).json({
        success: true,
        chatId: result.chatId,
        count: result.count,
        messages: result.messages,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * 4. Mark Message Read
   * POST /chat/:chatId/message/:messageId/read
   * Input: userId
   * Update read receipt in Firestore
   */
  markMessageRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId, messageId } = req.params;
      const { userId } = req.body;

      const result = await this.messageService.markMessageRead(chatId, messageId, userId);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * 5. Update Last Seen Message
   * POST /chat/:chatId/lastseen
   * Input: userId, messageId
   * Update last seen message per user in Firestore
   */
  updateLastSeen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { userId, messageId } = req.body;

      const result = await this.messageService.updateLastSeen(chatId, userId, messageId);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get Last Seen Metadata for chat
   * GET /chat/:chatId/lastseen
   */
  getLastSeen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const result = await this.messageService.getLastSeen(chatId);

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bonus: Edit Message
   * PUT /chat/:chatId/message/:messageId
   */
  editMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId, messageId } = req.params;
      const { senderId, text } = req.body;

      const message = await this.messageService.editMessage(chatId, messageId, senderId, text);

      res.status(200).json({
        success: true,
        message,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bonus: Delete Message
   * DELETE /chat/:chatId/message/:messageId
   */
  deleteMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId, messageId } = req.params;
      const { senderId } = req.body;

      const result = await this.messageService.deleteMessage(chatId, messageId, senderId);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
