import { env } from '../config/env';
import { IChatRepository, IMessageRepository, IUserRepository } from './interfaces';
import { InMemoryUserRepository } from './in-memory/in-memory-user.repository';
import { InMemoryChatRepository } from './in-memory/in-memory-chat.repository';
import { InMemoryMessageRepository } from './in-memory/in-memory-message.repository';
import { PrismaUserRepository } from './prisma/prisma-user.repository';
import { PrismaChatRepository } from './prisma/prisma-chat.repository';
import { FirestoreMessageRepository } from './firestore/firestore-message.repository';

export interface RepositoryContainer {
  userRepo: IUserRepository;
  chatRepo: IChatRepository;
  messageRepo: IMessageRepository;
}

// Singletons for default app lifecycle
let defaultUserRepository: IUserRepository | null = null;
let defaultChatRepository: IChatRepository | null = null;
let defaultMessageRepository: IMessageRepository | null = null;

export function getUserRepository(): IUserRepository {
  if (!defaultUserRepository) {
    if (env.DB_MODE === 'prisma') {
      defaultUserRepository = new PrismaUserRepository();
    } else {
      defaultUserRepository = new InMemoryUserRepository();
    }
  }
  return defaultUserRepository;
}

export function getChatRepository(): IChatRepository {
  if (!defaultChatRepository) {
    if (env.DB_MODE === 'prisma') {
      defaultChatRepository = new PrismaChatRepository();
    } else {
      defaultChatRepository = new InMemoryChatRepository();
    }
  }
  return defaultChatRepository;
}

export function getMessageRepository(): IMessageRepository {
  if (!defaultMessageRepository) {
    if (env.FIRESTORE_MODE === 'firestore') {
      defaultMessageRepository = new FirestoreMessageRepository();
    } else {
      defaultMessageRepository = new InMemoryMessageRepository();
    }
  }
  return defaultMessageRepository;
}

export function createRepositories(override?: Partial<RepositoryContainer>): RepositoryContainer {
  return {
    userRepo: override?.userRepo || getUserRepository(),
    chatRepo: override?.chatRepo || getChatRepository(),
    messageRepo: override?.messageRepo || getMessageRepository(),
  };
}
