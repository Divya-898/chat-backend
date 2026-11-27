import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { validateBody } from '../middleware/validate';
import { CreateUserSchema } from '../types/api';

export function createUserRoutes(userController: UserController): Router {
  const router = Router();

  /**
   * 6. List User Chats
   * GET /user/:userId/chats
   * Output: List of chats with member IDs from relational DB
   */
  router.get('/:userId/chats', userController.getUserChats);

  /**
   * User management helpers
   * POST /user
   * GET /user/:userId
   */
  router.post('/', validateBody(CreateUserSchema), userController.createUser);
  router.get('/:userId', userController.getUser);

  return router;
}
