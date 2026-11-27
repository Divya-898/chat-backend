import { Request, Response, NextFunction } from 'express';
import { ChatService } from '../services/chat.service';
import { UserService } from '../services/user.service';

export class UserController {
  constructor(
    private chatService: ChatService,
    private userService: UserService
  ) {}

  /**
   * 6. List User Chats
   * GET /user/:userId/chats
   * Output: List of chats with member IDs from relational DB
   */
  getUserChats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = req.params;
      const chats = await this.chatService.getUserChats(userId);

      res.status(200).json({
        success: true,
        userId,
        chats,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create User
   * POST /user
   */
  createUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, name, email } = req.body;
      const user = await this.userService.createUser({ id, name, email });

      res.status(201).json({
        success: true,
        user,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get User by ID
   * GET /user/:userId
   */
  getUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = req.params;
      const user = await this.userService.getUserById(userId);

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error) {
      next(error);
    }
  };
}
