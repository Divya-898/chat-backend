import { z } from 'zod';

export const CreateChatSchema = z.object({
  userAId: z.string().trim().min(1, 'userAId is required'),
  userBId: z.string().trim().min(1, 'userBId is required'),
}).refine(data => data.userAId !== data.userBId, {
  message: 'userAId and userBId must be different users',
  path: ['userBId'],
});

export type CreateChatInput = z.infer<typeof CreateChatSchema>;

export const SendMessageSchema = z.object({
  senderId: z.string().trim().min(1, 'senderId is required'),
  text: z.string().trim().min(1, 'text cannot be empty'),
});

export type SendMessageInput = z.infer<typeof SendMessageSchema>;

export const GetMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().optional(),
  after: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export type GetMessagesQuery = z.infer<typeof GetMessagesQuerySchema>;

export const MarkMessageReadSchema = z.object({
  userId: z.string().trim().min(1, 'userId is required'),
});

export type MarkMessageReadInput = z.infer<typeof MarkMessageReadSchema>;

export const UpdateLastSeenSchema = z.object({
  userId: z.string().trim().min(1, 'userId is required'),
  messageId: z.string().trim().min(1, 'messageId is required'),
});

export type UpdateLastSeenInput = z.infer<typeof UpdateLastSeenSchema>;

// Bonus schemas
export const CreateGroupChatSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  creatorId: z.string().trim().min(1, 'creatorId is required'),
  memberIds: z.array(z.string().trim().min(1)).min(1, 'At least one additional member is required'),
});

export type CreateGroupChatInput = z.infer<typeof CreateGroupChatSchema>;

export const AddMemberSchema = z.object({
  userId: z.string().trim().min(1, 'userId of requester is required'),
  newMemberId: z.string().trim().min(1, 'newMemberId is required'),
});

export type AddMemberInput = z.infer<typeof AddMemberSchema>;

export const RemoveMemberSchema = z.object({
  userId: z.string().trim().min(1, 'userId of requester is required'),
  memberIdToRemove: z.string().trim().min(1, 'memberIdToRemove is required'),
});

export type RemoveMemberInput = z.infer<typeof RemoveMemberSchema>;

export const EditMessageSchema = z.object({
  senderId: z.string().trim().min(1, 'senderId is required'),
  text: z.string().trim().min(1, 'text cannot be empty'),
});

export type EditMessageInput = z.infer<typeof EditMessageSchema>;

export const DeleteMessageSchema = z.object({
  senderId: z.string().trim().min(1, 'senderId is required'),
});

export type DeleteMessageInput = z.infer<typeof DeleteMessageSchema>;

export const CreateUserSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1, 'name is required'),
  email: z.string().email().optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
