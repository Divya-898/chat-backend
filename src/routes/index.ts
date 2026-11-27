import { Router } from 'express';
import { createChatRoutes } from './chat.routes';
import { createUserRoutes } from './user.routes';
import { ChatController } from '../controllers/chat.controller';
import { MessageController } from '../controllers/message.controller';
import { UserController } from '../controllers/user.controller';
import { getWebUiHtml } from '../views/ui';

export interface RouteControllers {
  chatController: ChatController;
  messageController: MessageController;
  userController: UserController;
}

export function createApiRouter(controllers: RouteControllers): Router {
  const router = Router();

  // Interactive Web UI for Browser
  router.get('/demo', (_req, res) => {
    res.setHeader('Content-Type', 'text/html');
    res.send(getWebUiHtml());
  });

  // Root endpoint: renders interactive UI in browser, JSON for API/curl
  router.get('/', (req, res): void => {
    if (req.accepts('html') && !req.accepts('json')) {
      res.setHeader('Content-Type', 'text/html');
      res.send(getWebUiHtml());
      return;
    }

    if (req.headers.accept && req.headers.accept.includes('text/html')) {
      res.setHeader('Content-Type', 'text/html');
      res.send(getWebUiHtml());
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Chat Backend API is running',
      endpoints: {
        webUi: 'GET /demo (Interactive Browser Playground)',
        health: 'GET /health',
        createChat: 'POST /chat/create',
        sendMessage: 'POST /chat/:chatId/message/send',
        getMessages: 'GET /chat/:chatId/messages',
        markRead: 'POST /chat/:chatId/message/:messageId/read',
        lastSeen: 'POST /chat/:chatId/lastseen',
        userChats: 'GET /user/:userId/chats',
      },
    });
  });

  // Health check
  router.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  router.use('/chat', createChatRoutes(controllers.chatController, controllers.messageController));
  router.use('/user', createUserRoutes(controllers.userController));

  return router;
}
