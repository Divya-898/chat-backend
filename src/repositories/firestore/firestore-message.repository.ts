import * as admin from 'firebase-admin';
import { GetMessagesOptions, IMessageRepository } from '../interfaces';
import { LastSeenRecord, Message } from '../../types/models';
import { getFirestore } from '../../config/firebase';

export class FirestoreMessageRepository implements IMessageRepository {
  private db: admin.firestore.Firestore;

  constructor(db?: admin.firestore.Firestore) {
    this.db = db || getFirestore();
  }

  async saveMessage(chatId: string, data: {
    id?: string;
    senderId: string;
    text: string;
    timestamp: string;
    readReceipts?: Record<string, string>;
  }): Promise<Message> {
    const messagesCollection = this.db.collection('chats').doc(chatId).collection('messages');
    const docRef = data.id ? messagesCollection.doc(data.id) : messagesCollection.doc();
    const id = docRef.id;

    const readReceipts: Record<string, string> = data.readReceipts || {
      [data.senderId]: data.timestamp,
    };

    const message: Message = {
      id,
      chatId,
      senderId: data.senderId,
      text: data.text,
      timestamp: data.timestamp,
      readReceipts,
      isDeleted: false,
      editedAt: null,
      createdAt: data.timestamp,
    };

    await docRef.set(message);
    return message;
  }

  async getMessages(chatId: string, options: GetMessagesOptions): Promise<Message[]> {
    let query: admin.firestore.Query = this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages');

    if (options.before) {
      query = query.where('timestamp', '<', options.before);
    }
    if (options.after) {
      query = query.where('timestamp', '>', options.after);
    }

    const orderDirection = options.order === 'desc' ? 'desc' : 'asc';
    query = query.orderBy('timestamp', orderDirection);

    if (options.limit && options.limit > 0) {
      query = query.limit(options.limit);
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
      } as Message;
    });
  }

  async getMessageById(chatId: string, messageId: string): Promise<Message | null> {
    const doc = await this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .doc(messageId)
      .get();

    if (!doc.exists) return null;
    return {
      ...doc.data(),
      id: doc.id,
    } as Message;
  }

  async markMessageRead(chatId: string, messageId: string, userId: string, timestamp: string): Promise<void> {
    const docRef = this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .doc(messageId);

    await docRef.update({
      [`readReceipts.${userId}`]: timestamp,
    });
  }

  async updateLastSeen(chatId: string, userId: string, messageId: string, timestamp: string): Promise<LastSeenRecord> {
    const docRef = this.db.collection('chats').doc(chatId);
    const record: LastSeenRecord = {
      userId,
      messageId,
      updatedAt: timestamp,
    };

    await docRef.set(
      {
        lastSeen: {
          [userId]: record,
        },
        updatedAt: timestamp,
      },
      { merge: true }
    );

    return record;
  }

  async getLastSeen(chatId: string): Promise<Record<string, LastSeenRecord>> {
    const doc = await this.db.collection('chats').doc(chatId).get();
    if (!doc.exists) return {};
    const data = doc.data();
    return data?.lastSeen || {};
  }

  async editMessage(chatId: string, messageId: string, text: string, editedAt: string): Promise<Message | null> {
    const docRef = this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .doc(messageId);

    const doc = await docRef.get();
    if (!doc.exists) return null;

    await docRef.update({
      text,
      editedAt,
    });

    const updated = await docRef.get();
    return {
      ...updated.data(),
      id: updated.id,
    } as Message;
  }

  async deleteMessage(chatId: string, messageId: string): Promise<boolean> {
    const docRef = this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .doc(messageId);

    const doc = await docRef.get();
    if (!doc.exists) return false;

    // Soft delete
    await docRef.update({
      isDeleted: true,
      text: 'This message was deleted',
    });

    return true;
  }
}
