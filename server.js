const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server: SocketIOServer } = require('socket.io');
const crypto = require('crypto');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10); // Fix #5: respect PORT env var

// Fix #4: Rate limiting config
const RATE_LIMIT_WINDOW_MS = 5000;      // 5-second sliding window
const RATE_LIMIT_MAX_MESSAGES = 10;     // max 10 messages per window

// Fix #2: Server-side per-socket state
const socketUsers = new Map();       // socketId → verified username
const socketRateLimits = new Map();  // socketId → [message timestamps]

// Fix #4: Sliding-window rate limiter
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

// Fix #1: Sanitization helpers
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
  // Only alphanumeric, underscores, and hyphens
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeAvatar(avatar) {
  if (typeof avatar !== 'string') return '👤';
  // Emoji shouldn't need more than 12 bytes; reject anything longer
  if (avatar.length > 12) return '👤';
  return avatar;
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

    // Fix #2: Client must register a username before sending messages.
    // The server stores it — messages can't spoof a different username.
    socket.on('register', (data) => {
      const username = sanitizeUsername(data?.username);
      if (!username) {
        socket.emit('register_error', { message: 'Invalid username. Use 2–20 alphanumeric characters, underscores, or hyphens.' });
        return;
      }
      socketUsers.set(socket.id, username);
      socket.join('general');
      console.log(`User "${username}" registered:`, socket.id);
    });

    socket.on('message', (data) => {
      // Fix #2: Username comes from server registry, not from the client payload
      const username = socketUsers.get(socket.id);
      if (!username) {
        socket.emit('error', { message: 'Not registered. Please reconnect.' });
        return;
      }

      // Fix #4: Rate limit enforcement
      if (isRateLimited(socket.id)) {
        socket.emit('rate_limited', { message: 'Slow down! Max 10 messages per 5 seconds.' });
        return;
      }

      // Fix #1: Validate and sanitize all incoming fields
      const text = sanitizeText(data?.text);
      if (!text) {
        socket.emit('error', { message: 'Invalid message text.' });
        return;
      }
      const avatar = sanitizeAvatar(data?.avatar);

      // Fix #3: Server assigns the ID via crypto.randomUUID() — no collision risk
      const message = {
        id: crypto.randomUUID(),
        text,
        username,            // verified server-side
        timestamp: Date.now(),
        avatar,
      };

      io.to('general').emit('message', message);
    });

    socket.on('disconnect', (reason) => {
      socketUsers.delete(socket.id);
      socketRateLimits.delete(socket.id);
      console.log('User disconnected:', socket.id, 'Reason:', reason);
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
