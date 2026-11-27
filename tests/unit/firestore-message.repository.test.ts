import { FirestoreMessageRepository } from '../../src/repositories/firestore/firestore-message.repository';

describe('FirestoreMessageRepository Unit Tests (Mocked Firestore DB)', () => {
  let mockDb: any;
  let repo: FirestoreMessageRepository;

  beforeEach(() => {
    const mockDocData: Record<string, any> = {};

    const createDocMock = (path: string) => ({
      id: path.split('/').pop() || 'mock-id',
      set: jest.fn().mockImplementation(async (data: any, options?: any) => {
        if (options?.merge && mockDocData[path]) {
          mockDocData[path] = { ...mockDocData[path], ...data };
        } else {
          mockDocData[path] = { ...data };
        }
      }),
      get: jest.fn().mockImplementation(async () => ({
        exists: !!mockDocData[path],
        data: () => mockDocData[path],
        id: path.split('/').pop() || 'mock-id',
      })),
      update: jest.fn().mockImplementation(async (data: any) => {
        if (!mockDocData[path]) throw new Error('Document does not exist');
        mockDocData[path] = { ...mockDocData[path], ...data };
      }),
      collection: jest.fn().mockImplementation((subCol: string) => createColMock(`${path}/${subCol}`)),
    });

    const createColMock = (colPath: string) => {
      const colObj: any = {
        doc: jest.fn().mockImplementation((docId?: string) => {
          const id = docId || 'gen-doc-id-123';
          return createDocMock(`${colPath}/${id}`);
        }),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        get: jest.fn().mockImplementation(async () => {
          const docs = Object.keys(mockDocData)
            .filter(k => k.startsWith(colPath))
            .map(k => ({
              id: k.split('/').pop(),
              data: () => mockDocData[k],
            }));
          return { docs };
        }),
      };
      return colObj;
    };

    mockDb = {
      collection: jest.fn().mockImplementation((col: string) => createColMock(col)),
    };

    repo = new FirestoreMessageRepository(mockDb as any);
  });

  it('saves and retrieves message via Firestore SDK', async () => {
    const saved = await repo.saveMessage('chat_100', {
      id: 'msg_1',
      senderId: 'user_a',
      text: 'Hello from firestore',
      timestamp: '2026-11-24T12:00:00.000Z',
    });

    expect(saved.id).toBe('msg_1');
    expect(saved.chatId).toBe('chat_100');
    expect(saved.text).toBe('Hello from firestore');

    const fetched = await repo.getMessageById('chat_100', 'msg_1');
    expect(fetched).not.toBeNull();
    expect(fetched?.text).toBe('Hello from firestore');
  });

  it('updates read receipt in message document', async () => {
    await repo.saveMessage('chat_100', {
      id: 'msg_2',
      senderId: 'user_a',
      text: 'Read me',
      timestamp: '2026-11-24T12:00:00.000Z',
    });

    await repo.markMessageRead('chat_100', 'msg_2', 'user_b', '2026-11-24T12:05:00.000Z');
    const msg = await repo.getMessageById('chat_100', 'msg_2');
    expect(msg).toBeDefined();
  });

  it('updates and gets last seen record', async () => {
    const record = await repo.updateLastSeen('chat_100', 'user_b', 'msg_2', '2026-11-24T12:05:00.000Z');
    expect(record.userId).toBe('user_b');
    expect(record.messageId).toBe('msg_2');

    const lastSeen = await repo.getLastSeen('chat_100');
    expect(lastSeen['user_b']).toBeDefined();
    expect(lastSeen['user_b'].messageId).toBe('msg_2');
  });

  it('edits message text', async () => {
    await repo.saveMessage('chat_100', {
      id: 'msg_edit',
      senderId: 'user_a',
      text: 'Original',
      timestamp: '2026-11-24T12:00:00.000Z',
    });

    const edited = await repo.editMessage('chat_100', 'msg_edit', 'New text', '2026-11-24T12:01:00.000Z');
    expect(edited?.text).toBe('New text');
    expect(edited?.editedAt).toBe('2026-11-24T12:01:00.000Z');
  });

  it('deletes message (soft delete)', async () => {
    await repo.saveMessage('chat_100', {
      id: 'msg_del',
      senderId: 'user_a',
      text: 'Delete me',
      timestamp: '2026-11-24T12:00:00.000Z',
    });

    const deleted = await repo.deleteMessage('chat_100', 'msg_del');
    expect(deleted).toBe(true);

    const doc = await repo.getMessageById('chat_100', 'msg_del');
    expect(doc?.isDeleted).toBe(true);
  });
});
