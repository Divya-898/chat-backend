import * as admin from 'firebase-admin';
import { env } from './env';
import fs from 'fs';

let firestoreInstance: admin.firestore.Firestore | null = null;

export function getFirestore(): admin.firestore.Firestore {
  if (firestoreInstance) {
    return firestoreInstance;
  }

  if (admin.apps.length === 0) {
    const config: admin.AppOptions = {};

    if (env.FIRESTORE_EMULATOR_HOST) {
      process.env.FIRESTORE_EMULATOR_HOST = env.FIRESTORE_EMULATOR_HOST;
    }

    if (env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      const serviceAccount = JSON.parse(fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf-8'));
      config.credential = admin.credential.cert(serviceAccount);
      if (serviceAccount.project_id) {
        config.projectId = serviceAccount.project_id;
      }
    } else if (env.FIREBASE_PROJECT_ID) {
      config.projectId = env.FIREBASE_PROJECT_ID;
    }

    admin.initializeApp(config);
  }

  firestoreInstance = admin.firestore();
  return firestoreInstance;
}
