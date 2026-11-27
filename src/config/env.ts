import dotenv from 'dotenv';
dotenv.config();

export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  DB_MODE: 'prisma' | 'memory';
  FIRESTORE_MODE: 'firestore' | 'memory';
  FIREBASE_SERVICE_ACCOUNT_PATH?: string;
  FIREBASE_PROJECT_ID?: string;
  FIRESTORE_EMULATOR_HOST?: string;
}

export const env: EnvConfig = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/chat_db?schema=public',
  DB_MODE: (process.env.DB_MODE as 'prisma' | 'memory') || 'memory',
  FIRESTORE_MODE: (process.env.FIRESTORE_MODE as 'firestore' | 'memory') || 'memory',
  FIREBASE_SERVICE_ACCOUNT_PATH: process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT,
  FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST,
};
