export function getWebUiHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chat Backend - Interactive Playground</title>
  <style>
    :root {
      --bg: #0f172a;
      --panel: #1e293b;
      --panel-hover: #334155;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #3b82f6;
      --primary-hover: #2563eb;
      --success: #10b981;
      --bubble-me: #2563eb;
      --bubble-them: #334155;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: var(--bg); color: var(--text); height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    
    header {
      background: var(--panel);
      padding: 12px 20px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .badge {
      background: rgba(16, 185, 129, 0.2);
      color: var(--success);
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .user-select {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    select, input, button {
      background: #0f172a;
      border: 1px solid var(--border);
      color: var(--text);
      padding: 8px 12px;
      border-radius: 6px;
      outline: none;
      font-size: 14px;
    }
    select:focus, input:focus { border-color: var(--primary); }
    button {
      background: var(--primary);
      color: white;
      border: none;
      cursor: pointer;
      font-weight: 500;
      transition: background 0.15s;
    }
    button:hover { background: var(--primary-hover); }
    button.secondary {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text-muted);
    }
    button.secondary:hover { background: var(--panel-hover); color: var(--text); }
    
    .container {
      display: flex;
      flex: 1;
      overflow: hidden;
    }
    .sidebar {
      width: 320px;
      background: var(--panel);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
    }
    .sidebar-section {
      padding: 16px;
      border-bottom: 1px solid var(--border);
    }
    .sidebar-section h3 {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 10px;
    }
    .chat-list {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
    }
    .chat-card {
      padding: 12px;
      border-radius: 8px;
      background: rgba(255,255,255,0.03);
      margin-bottom: 8px;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s;
    }
    .chat-card:hover { background: var(--panel-hover); }
    .chat-card.active { border-color: var(--primary); background: rgba(59, 130, 246, 0.15); }
    .chat-card .title { font-weight: 600; font-size: 14px; margin-bottom: 4px; display: flex; justify-content: space-between; }
    .chat-card .meta { font-size: 11px; color: var(--text-muted); }
    
    .main-chat {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #090d16;
    }
    .chat-topbar {
      padding: 14px 20px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .messages-area {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .empty-state {
      margin: auto;
      text-align: center;
      color: var(--text-muted);
      max-width: 360px;
    }
    .msg-bubble-wrap {
      display: flex;
      flex-direction: column;
      max-width: 65%;
    }
    .msg-bubble-wrap.me {
      align-self: flex-end;
      align-items: flex-end;
    }
    .msg-bubble-wrap.them {
      align-self: flex-start;
      align-items: flex-start;
    }
    .msg-sender {
      font-size: 11px;
      color: var(--text-muted);
      margin-bottom: 3px;
    }
    .msg-bubble {
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 14px;
      line-height: 1.4;
      position: relative;
    }
    .msg-bubble.me {
      background: var(--bubble-me);
      color: white;
      border-bottom-right-radius: 2px;
    }
    .msg-bubble.them {
      background: var(--bubble-them);
      color: var(--text);
      border-bottom-left-radius: 2px;
    }
    .msg-footer {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 10px;
      color: var(--text-muted);
      margin-top: 4px;
    }
    .read-badge {
      color: #60a5fa;
      font-weight: 500;
    }
    .msg-action-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 2px 4px;
      font-size: 11px;
    }
    .msg-action-btn:hover { color: white; text-decoration: underline; }
    
    .chat-bottom {
      padding: 14px 20px;
      background: var(--panel);
      border-top: 1px solid var(--border);
      display: flex;
      gap: 10px;
    }
    .chat-bottom input { flex: 1; }
    
    .log-panel {
      height: 150px;
      background: #020617;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
    }
    .log-header {
      padding: 6px 16px;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      border-bottom: 1px solid #1e293b;
      display: flex;
      justify-content: space-between;
    }
    .log-content {
      flex: 1;
      padding: 8px 16px;
      overflow-y: auto;
      font-family: monospace;
      font-size: 12px;
      color: #a5f3fc;
    }
    .log-item { margin-bottom: 4px; }
    .log-method { color: #f59e0b; font-weight: bold; }
    .log-status { color: #10b981; }
  </style>
</head>
<body>

  <header>
    <div style="display: flex; align-items: center; gap: 12px;">
      <h2>💬 Chat Backend Web UI</h2>
      <span class="badge">API Ready</span>
    </div>
    <div class="user-select">
      <span style="font-size: 13px; color: var(--text-muted);">Acting As:</span>
      <select id="currentUserSelect" onchange="switchCurrentUser()">
        <option value="user_alice_01">Alice Johnson (user_alice_01)</option>
        <option value="user_bob_02">Bob Smith (user_bob_02)</option>
        <option value="user_charlie_03">Charlie Brown (user_charlie_03)</option>
      </select>
      <button class="secondary" onclick="seedSampleData()">🌱 Run Seed</button>
    </div>
  </header>

  <div class="container">
    <!-- Sidebar -->
    <div class="sidebar">
      <div class="sidebar-section">
        <h3>Create 1:1 Direct Chat</h3>
        <div style="display: flex; gap: 6px;">
          <select id="targetUserSelect" style="flex: 1;">
            <option value="user_bob_02">Bob (user_bob_02)</option>
            <option value="user_alice_01">Alice (user_alice_01)</option>
            <option value="user_charlie_03">Charlie (user_charlie_03)</option>
          </select>
          <button onclick="createDirectChat()">Start Chat</button>
        </div>
      </div>

      <div class="sidebar-section">
        <h3>Bonus: Create Group Chat</h3>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <input id="groupNameInput" placeholder="Group Name (e.g. Design Team)" />
          <button class="secondary" onclick="createGroupChat()">Create Group</button>
        </div>
      </div>

      <div class="sidebar-section" style="display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0;">My Chats</h3>
        <button class="secondary" style="padding: 4px 8px; font-size: 12px;" onclick="loadUserChats()">↻ Refresh</button>
      </div>

      <div class="chat-list" id="chatListContainer">
        <div style="text-align: center; color: var(--text-muted); padding: 20px; font-size: 13px;">
          Loading chats...
        </div>
      </div>
    </div>

    <!-- Main Chat Window -->
    <div class="main-chat">
      <div class="chat-topbar" id="chatTopBar">
        <div>
          <h3 id="activeChatTitle" style="font-size: 15px;">Select a chat to begin</h3>
          <span id="activeChatSubtitle" style="font-size: 12px; color: var(--text-muted);">Relational DB & Firebase Firestore ready</span>
        </div>
        <div id="chatTopActions" style="display: none;">
          <button class="secondary" onclick="refreshMessages()">↻ Refresh</button>
        </div>
      </div>

      <div class="messages-area" id="messagesContainer">
        <div class="empty-state">
          <div style="font-size: 40px; margin-bottom: 10px;">💬</div>
          <h3>Welcome to Chat Backend</h3>
          <p style="font-size: 13px; margin-top: 6px;">Select an existing chat on the left or create a new one to test real-time messaging, read receipts, and last-seen tracking.</p>
        </div>
      </div>

      <div class="chat-bottom">
        <input id="messageTextInput" placeholder="Type a message..." onkeydown="if(event.key === 'Enter') sendMessage()" disabled />
        <button id="sendBtn" onclick="sendMessage()" disabled>Send</button>
      </div>
    </div>
  </div>

  <!-- Realtime API Logs Drawer -->
  <div class="log-panel">
    <div class="log-header">
      <span>API REQUEST & RESPONSE INSPECTOR</span>
      <span style="cursor: pointer;" onclick="document.getElementById('logContent').innerHTML = ''">Clear</span>
    </div>
    <div class="log-content" id="logContent">
      <div class="log-item">System: Ready. Select a chat to test API endpoints.</div>
    </div>
  </div>

  <script>
    let activeChatId = null;

    function logApi(method, url, status, res) {
      const container = document.getElementById('logContent');
      const item = document.createElement('div');
      item.className = 'log-item';
      item.innerHTML = \`<span class="log-method">\${method}</span> \${url} -> <span class="log-status">\${status}</span> <span style="color:#cbd5e1">\${JSON.stringify(res).slice(0, 150)}\${JSON.stringify(res).length > 150 ? '...' : ''}</span>\`;
      container.prepend(item);
    }

    function getCurrentUserId() {
      return document.getElementById('currentUserSelect').value;
    }

    function switchCurrentUser() {
      loadUserChats();
      if (activeChatId) {
        loadMessages(activeChatId);
      }
    }

    async function apiRequest(url, method = 'GET', body = null) {
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
      };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(url, opts);
      const data = await res.json();
      logApi(method, url, res.status, data);
      return { ok: res.ok, status: res.status, data };
    }

    async function loadUserChats() {
      const userId = getCurrentUserId();
      const listEl = document.getElementById('chatListContainer');
      const res = await apiRequest(\`/user/\${userId}/chats\`);
      
      if (!res.ok || !res.data.chats || res.data.chats.length === 0) {
        listEl.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 20px; font-size: 13px;">No chats found. Click Start Chat above!</div>';
        return;
      }

      listEl.innerHTML = '';
      res.data.chats.forEach(chat => {
        const div = document.createElement('div');
        div.className = \`chat-card \${activeChatId === chat.chatId ? 'active' : ''}\`;
        const title = chat.name ? chat.name : (chat.type === 'DIRECT' ? '1:1 Direct Chat' : 'Group Chat');
        const others = chat.members.filter(m => m !== userId).join(', ');
        
        div.innerHTML = \`
          <div class="title">
            <span>\${title}</span>
            <span style="font-size: 10px; color: var(--primary);">\${chat.type}</span>
          </div>
          <div class="meta">Members: \${chat.members.join(', ')}</div>
          <div class="meta" style="margin-top: 2px;">Chat ID: \${chat.chatId.slice(0, 8)}...</div>
        \`;
        div.onclick = () => selectChat(chat.chatId, title, chat.members);
        listEl.appendChild(div);
      });
    }

    async function createDirectChat() {
      const userAId = getCurrentUserId();
      const userBId = document.getElementById('targetUserSelect').value;
      if (userAId === userBId) {
        alert('Please choose a different user to chat with!');
        return;
      }
      const res = await apiRequest('/chat/create', 'POST', { userAId, userBId });
      if (res.ok) {
        await loadUserChats();
        selectChat(res.data.chatId, '1:1 Direct Chat', [userAId, userBId]);
      } else {
        alert(res.data.error ? res.data.error.message : 'Error creating chat');
      }
    }

    async function createGroupChat() {
      const name = document.getElementById('groupNameInput').value.trim();
      if (!name) {
        alert('Please enter a group name');
        return;
      }
      const creatorId = getCurrentUserId();
      const memberIds = ['user_alice_01', 'user_bob_02', 'user_charlie_03'].filter(id => id !== creatorId);
      
      const res = await apiRequest('/chat/group/create', 'POST', { name, creatorId, memberIds });
      if (res.ok) {
        document.getElementById('groupNameInput').value = '';
        await loadUserChats();
        selectChat(res.data.chatId, name, [creatorId, ...memberIds]);
      } else {
        alert(res.data.error ? res.data.error.message : 'Error creating group');
      }
    }

    function selectChat(chatId, title, members) {
      activeChatId = chatId;
      document.getElementById('activeChatTitle').innerText = title;
      document.getElementById('activeChatSubtitle').innerText = \`Members: \${members.join(', ')} | ID: \${chatId}\`;
      document.getElementById('chatTopActions').style.display = 'block';
      document.getElementById('messageTextInput').disabled = false;
      document.getElementById('sendBtn').disabled = false;
      document.getElementById('messageTextInput').focus();

      loadUserChats();
      loadMessages(chatId);
    }

    async function loadMessages(chatId) {
      if (!chatId) return;
      const res = await apiRequest(\`/chat/\${chatId}/messages?limit=50&order=asc\`);
      const container = document.getElementById('messagesContainer');
      const currentUserId = getCurrentUserId();

      if (!res.ok || !res.data.messages || res.data.messages.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No messages yet. Send the first message below!</p></div>';
        return;
      }

      container.innerHTML = '';
      res.data.messages.forEach(msg => {
        const isMe = msg.senderId === currentUserId;
        const wrap = document.createElement('div');
        wrap.className = \`msg-bubble-wrap \${isMe ? 'me' : 'them'}\`;

        const readers = Object.keys(msg.readReceipts || {});
        const hasRead = readers.includes(currentUserId);

        const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        wrap.innerHTML = \`
          <span class="msg-sender">\${msg.senderId}</span>
          <div class="msg-bubble \${isMe ? 'me' : 'them'}">
            \${msg.isDeleted ? '<em>This message was deleted</em>' : msg.text}
          </div>
          <div class="msg-footer">
            <span>\${timeStr}</span>
            <span class="read-badge">\${readers.length > 1 ? '✓✓ Read' : '✓ Sent'}</span>
            \${!isMe && !hasRead ? \`<button class="msg-action-btn" onclick="markRead('\${msg.id}')">Mark Read</button>\` : ''}
            \${isMe && !msg.isDeleted ? \`<button class="msg-action-btn" onclick="deleteMessage('\${msg.id}')">Delete</button>\` : ''}
          </div>
        \`;
        container.appendChild(wrap);
      });

      container.scrollTop = container.scrollHeight;
    }

    async function sendMessage() {
      const input = document.getElementById('messageTextInput');
      const text = input.value.trim();
      if (!text || !activeChatId) return;

      const senderId = getCurrentUserId();
      input.value = '';

      const res = await apiRequest(\`/chat/\${activeChatId}/message/send\`, 'POST', {
        senderId,
        text
      });

      if (res.ok) {
        await loadMessages(activeChatId);
      } else {
        alert(res.data.error ? res.data.error.message : 'Error sending message');
      }
    }

    async function markRead(messageId) {
      if (!activeChatId) return;
      const userId = getCurrentUserId();
      const res = await apiRequest(\`/chat/\${activeChatId}/message/\${messageId}/read\`, 'POST', { userId });
      if (res.ok) {
        loadMessages(activeChatId);
      }
    }

    async function deleteMessage(messageId) {
      if (!activeChatId || !confirm('Delete this message?')) return;
      const senderId = getCurrentUserId();
      const res = await apiRequest(\`/chat/\${activeChatId}/message/\${messageId}\`, 'DELETE', { senderId });
      if (res.ok) {
        loadMessages(activeChatId);
      }
    }

    async function seedSampleData() {
      // Create seed users
      await apiRequest('/user', 'POST', { id: 'user_alice_01', name: 'Alice Johnson', email: 'alice@example.com' });
      await apiRequest('/user', 'POST', { id: 'user_bob_02', name: 'Bob Smith', email: 'bob@example.com' });
      await apiRequest('/user', 'POST', { id: 'user_charlie_03', name: 'Charlie Brown', email: 'charlie@example.com' });
      
      // Create direct chat
      const chatRes = await apiRequest('/chat/create', 'POST', { userAId: 'user_alice_01', userBId: 'user_bob_02' });
      if (chatRes.ok) {
        await apiRequest(\`/chat/\${chatRes.data.chatId}/message/send\`, 'POST', { senderId: 'user_alice_01', text: 'Hi Bob! Welcome to the chat backend demo!' });
        await apiRequest(\`/chat/\${chatRes.data.chatId}/message/send\`, 'POST', { senderId: 'user_bob_02', text: 'Hey Alice! Everything is working great.' });
        loadUserChats();
        selectChat(chatRes.data.chatId, '1:1 Direct Chat', ['user_alice_01', 'user_bob_02']);
      }
    }

    function refreshMessages() {
      if (activeChatId) loadMessages(activeChatId);
    }

    // Auto-init on load
    seedSampleData();
  </script>
</body>
</html>`;
}
