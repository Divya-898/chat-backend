import { createApp } from './app';
import { env } from './config/env';
import { disconnectPrisma } from './config/database';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 Chat Backend Server running on port ${env.PORT}`);
  console.log(`📦 Database Mode: ${env.DB_MODE}`);
  console.log(`🔥 Firestore Mode: ${env.FIRESTORE_MODE}`);
  console.log(`🌍 Environment: ${env.NODE_ENV}`);
  console.log(`===============================================`);
});

const gracefulShutdown = async (signal: string) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    console.log('HTTP server closed.');
    if (env.DB_MODE === 'prisma') {
      await disconnectPrisma();
      console.log('Database disconnected.');
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
