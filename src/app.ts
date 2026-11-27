import express, { Express } from 'express';
import cors from 'cors';
import { RepositoryContainer, createRepositories } from './repositories';
import { ChatService } from './services/chat.service';
import { MessageService } from './services/message.service';
import { UserService } from './services/user.service';
import { ChatController } from './controllers/chat.controller';
import { MessageController } from './controllers/message.controller';
import { UserController } from './controllers/user.controller';
import { createApiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp(repoOverride?: Partial<RepositoryContainer>): Express {
  const app = express();

  // Basic Middleware
  app.use(cors());
  app.use(express.json());

  // Instantiate Repositories
  const repos = createRepositories(repoOverride);

  // Instantiate Services
  const userService = new UserService(repos.userRepo);
  const chatService = new ChatService(repos.chatRepo, repos.userRepo, repos.messageRepo);
  const messageService = new MessageService(repos.chatRepo, repos.messageRepo);

  // Instantiate Controllers
  const chatController = new ChatController(chatService);
  const messageController = new MessageController(messageService);
  const userController = new UserController(chatService, userService);

  // Mount API Routes
  const apiRouter = createApiRouter({
    chatController,
    messageController,
    userController,
  });

  // Mount at root so endpoints match exact requirements:
  // POST /chat/create, POST /chat/:chatId/message/send, GET /user/:userId/chats
  app.use('/', apiRouter);

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found',
      },
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
