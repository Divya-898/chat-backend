import { createRepositories } from './repositories';
import { ChatService } from './services/chat.service';
import { MessageService } from './services/message.service';
import { UserService } from './services/user.service';

async function seed() {
  console.log('🌱 Starting seed script...');
  const repos = createRepositories();
  const userService = new UserService(repos.userRepo);
  const chatService = new ChatService(repos.chatRepo, repos.userRepo, repos.messageRepo);
  const messageService = new MessageService(repos.chatRepo, repos.messageRepo);

  // 1. Create Users
  const alice = await userService.createUser({
    id: 'user_alice_01',
    name: 'Alice Johnson',
    email: 'alice@example.com',
  });
  console.log(`👤 Created User: ${alice.name} (${alice.id})`);

  const bob = await userService.createUser({
    id: 'user_bob_02',
    name: 'Bob Smith',
    email: 'bob@example.com',
  });
  console.log(`👤 Created User: ${bob.name} (${bob.id})`);

  const charlie = await userService.createUser({
    id: 'user_charlie_03',
    name: 'Charlie Brown',
    email: 'charlie@example.com',
  });
  console.log(`👤 Created User: ${charlie.name} (${charlie.id})`);

  // 2. Create 1:1 Chat between Alice and Bob
  const directChatResult = await chatService.createOrGetDirectChat(alice.id, bob.id);
  console.log(`💬 Created Direct Chat: ${directChatResult.chatId} between ${alice.id} and ${bob.id}`);

  // 3. Send sample messages in 1:1 chat
  const msg1 = await messageService.sendMessage(directChatResult.chatId, alice.id, 'Hello Bob! How are you doing?');
  console.log(`📨 Message sent by Alice: "${msg1.text}" (id: ${msg1.id})`);

  const msg2 = await messageService.sendMessage(directChatResult.chatId, bob.id, 'Hey Alice! All good here, thanks.');
  console.log(`📨 Message sent by Bob: "${msg2.text}" (id: ${msg2.id})`);

  // 4. Mark msg1 as read by Bob
  await messageService.markMessageRead(directChatResult.chatId, msg1.id, bob.id);
  console.log(`👀 Bob marked msg1 as read`);

  // 5. Update Bob's last seen to msg2
  await messageService.updateLastSeen(directChatResult.chatId, bob.id, msg2.id);
  console.log(`⏱️ Updated Bob's last seen to msg2`);

  // 6. Create Group Chat
  const groupChat = await chatService.createGroupChat('Core Team', alice.id, [bob.id, charlie.id]);
  console.log(`👥 Created Group Chat: "${groupChat.name}" (${groupChat.id}) with members: ${alice.id}, ${bob.id}, ${charlie.id}`);

  console.log('✅ Seed completed successfully!');
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
