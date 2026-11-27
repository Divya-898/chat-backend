export type ChatType = 'DIRECT' | 'GROUP';
export type MemberRole = 'MEMBER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMember {
  id: string;
  chatId: string;
  userId: string;
  role: MemberRole;
  joinedAt: Date;
}

export interface Chat {
  id: string;
  type: ChatType;
  name?: string | null;
  createdAt: Date;
  updatedAt: Date;
  members: ChatMember[];
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  timestamp: string; // ISO 8601 string
  readReceipts: Record<string, string>; // userId -> ISO timestamp
  isDeleted?: boolean;
  editedAt?: string | null;
  createdAt?: string;
}

export interface LastSeenRecord {
  userId: string;
  messageId: string;
  updatedAt: string;
}

export interface ChatMetadata {
  chatId: string;
  lastSeen: Record<string, LastSeenRecord>; // userId -> LastSeenRecord
  updatedAt: string;
}

export interface UserChatSummary {
  chatId: string;
  type: ChatType;
  name?: string | null;
  createdAt: string;
  members: string[]; // List of user IDs
  lastSeen?: Record<string, LastSeenRecord>;
}
