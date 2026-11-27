import { Request, Response, NextFunction } from 'express';
import { ChatService } from '../services/chat.service';

export class ChatController {
  constructor(private chatService: ChatService) {}

  /**
   * 1. Create or Get Chat
   * POST /chat/create
   * Input: userAId, userBId
   * Output: chatId
   */
  createOrGetChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userAId, userBId } = req.body;
      const result = await this.chatService.createOrGetDirectChat(userAId, userBId);

      res.status(result.isNew ? 201 : 200).json({
        success: true,
        chatId: result.chatId,
        isNew: result.isNew,
        chat: {
          id: result.chat.id,
          type: result.chat.type,
          members: result.chat.members.map(m => m.userId),
          createdAt: result.chat.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bonus: Group Chat Creation
   * POST /chat/group/create
   */
  createGroupChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, creatorId, memberIds } = req.body;
      const chat = await this.chatService.createGroupChat(name, creatorId, memberIds);

      res.status(201).json({
        success: true,
        chatId: chat.id,
        chat: {
          id: chat.id,
          name: chat.name,
          type: chat.type,
          members: chat.members.map(m => ({ userId: m.userId, role: m.role })),
          createdAt: chat.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get chat by ID
   * GET /chat/:chatId
   */
  getChat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const chat = await this.chatService.getChatById(chatId);

      res.status(200).json({
        success: true,
        chat: {
          id: chat.id,
          name: chat.name,
          type: chat.type,
          members: chat.members.map(m => ({ userId: m.userId, role: m.role, joinedAt: m.joinedAt })),
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bonus: Add member to chat
   * POST /chat/:chatId/members/add
   */
  addMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { userId, newMemberId } = req.body;
      const member = await this.chatService.addMember(chatId, userId, newMemberId);

      res.status(200).json({
        success: true,
        member: {
          chatId: member.chatId,
          userId: member.userId,
          role: member.role,
          joinedAt: member.joinedAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bonus: Remove member from chat
   * POST /chat/:chatId/members/remove
   */
  removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { userId, memberIdToRemove } = req.body;
      await this.chatService.removeMember(chatId, userId, memberIdToRemove);

      res.status(200).json({
        success: true,
        message: `Member '${memberIdToRemove}' removed successfully`,
      });
    } catch (error) {
      next(error);
    }
  };
}
