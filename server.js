const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server: SocketIOServer } = require('socket.io');
const crypto = require('crypto');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

// Rate limiting config
const RATE_LIMIT_WINDOW_MS = 5000;
const RATE_LIMIT_MAX_MESSAGES = 10;

// Per-socket state
const socketUsers = new Map();       // socketId → { username, displayName, avatar }
const socketRateLimits = new Map();  // socketId → [message timestamps]
const socketTyping = new Set();      // socketIds currently typing
const messageOwners = new Map();     // messageId → socketId (for read receipts)
const MESSAGE_OWNER_MAX = 1000;      // cap to prevent unbounded growth

// Rate limiter
function isRateLimited(socketId) {
  const now = Date.now();
  const timestamps = socketRateLimits.get(socketId) || [];
  const recent = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_MESSAGES) {
    socketRateLimits.set(socketId, recent);
    return true;
  }
  recent.push(now);
  socketRateLimits.set(socketId, recent);
  return false;
}

// Sanitizers
function sanitizeText(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > 500) return null;
  return trimmed;
}

function sanitizeUsername(username) {
  if (typeof username !== 'string') return null;
  const trimmed = username.trim();
  if (trimmed.length < 2 || trimmed.length > 20) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeDisplayName(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.length > 30) return null;
  return trimmed;
}

function sanitizeAvatar(avatar) {
  if (typeof avatar !== 'string') return '👤';
  if (avatar.length > 12) return '👤';
  return avatar;
}

function sanitizeClientMsgId(id) {
  if (typeof id !== 'string') return null;
  if (id.length > 50) return null;
  return id;
}

// Helpers
function getOnlineUsers() {
  return Array.from(socketUsers.values());
}

function getTypingUsers(excludeSocketId) {
  const names = [];
  for (const sid of socketTyping) {
    if (sid === excludeSocketId) continue;
    const user = socketUsers.get(sid);
    if (user) names.push(user.displayName || user.username);
  }
  return names;
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
      credentials: false,
    },
    allowEIO3: true,
    transports: ['polling', 'websocket'],
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Register username + display info
    socket.on('register', (data) => {
      const username = sanitizeUsername(data?.username);
      if (!username) {
        socket.emit('register_error', { message: 'Invalid username. Use 2–20 alphanumeric characters, underscores, or hyphens.' });
        return;
      }
      const displayName = sanitizeDisplayName(data?.displayName) || username;
      const avatar = sanitizeAvatar(data?.avatar);

      socketUsers.set(socket.id, { username, displayName, avatar });
      socket.join('general');
      console.log(`User "${username}" registered:`, socket.id);

      // Broadcast updated online users list to the whole room
      io.to('general').emit('users_update', getOnlineUsers());
    });

    // Typing indicators
    socket.on('typing_start', () => {
      if (!socketUsers.has(socket.id)) return;
      socketTyping.add(socket.id);
      socket.to('general').emit('typing_update', getTypingUsers(socket.id));
    });

    socket.on('typing_stop', () => {
      socketTyping.delete(socket.id);
      socket.to('general').emit('typing_update', getTypingUsers(socket.id));
    });

    // Message sending
    socket.on('message', (data) => {
      const username = socketUsers.get(socket.id)?.username;
      if (!username) {
        socket.emit('error', { message: 'Not registered. Please reconnect.' });
        return;
      }

      if (isRateLimited(socket.id)) {
        socket.emit('rate_limited', { message: 'Slow down! Max 10 messages per 5 seconds.' });
        return;
      }

      const text = sanitizeText(data?.text);
      if (!text) {
        socket.emit('error', { message: 'Invalid message text.' });
        return;
      }
      const avatar = sanitizeAvatar(data?.avatar);
      const clientMsgId = sanitizeClientMsgId(data?.clientMsgId);

      const message = {
        id: crypto.randomUUID(),
        text,
        username,
        timestamp: Date.now(),
        avatar,
        clientMsgId,
      };

      // Track who sent this message for read receipts (cap map size)
      if (messageOwners.size >= MESSAGE_OWNER_MAX) {
        const firstKey = messageOwners.keys().next().value;
        messageOwners.delete(firstKey);
      }
      messageOwners.set(message.id, socket.id);

      // Stop typing when they send a message
      socketTyping.delete(socket.id);
      socket.to('general').emit('typing_update', getTypingUsers(socket.id));

      io.to('general').emit('message', message);
    });

    // Read receipts: a client tells the server which messages they've seen
    socket.on('read_receipt', ({ messageId }) => {
      if (typeof messageId !== 'string') return;
      const ownerSocketId = messageOwners.get(messageId);
      if (ownerSocketId && ownerSocketId !== socket.id) {
        io.to(ownerSocketId).emit('message_read', { messageId });
        // Once read, no need to track it anymore
        messageOwners.delete(messageId);
      }
    });

    socket.on('disconnect', (reason) => {
      socketUsers.delete(socket.id);
      socketRateLimits.delete(socket.id);
      socketTyping.delete(socket.id);
      console.log('User disconnected:', socket.id, 'Reason:', reason);

      // Broadcast updated online users to remaining members
      io.to('general').emit('users_update', getOnlineUsers());
      io.to('general').emit('typing_update', getTypingUsers(socket.id));
    });

    socket.on('error', (error) => {
      console.log('Socket error for', socket.id, ':', error);
    });
  });

  io.engine.on('connection_error', (err) => {
    console.log('Connection error:', err.code, err.message);
  });

  httpServer
    .once('error', (err) => {
      console.error('HTTP Server error:', err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`Server ready on http://${hostname}:${port}`);
    });
});
