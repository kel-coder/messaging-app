const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server: SocketIOServer } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = 3000;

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
      origin: true, // Allow all origins
      methods: ['GET', 'POST'],
      credentials: false
    },
    allowEIO3: true,
    transports: ['polling', 'websocket']
  });

  console.log('Socket.IO server initialized');

  io.on('connection', (socket) => {
    console.log('🔌 User connected:', socket.id);

    // Join the general room
    socket.join('general');
    console.log('📥 User joined general room:', socket.id);

    // Handle incoming messages
    socket.on('message', (data) => {
      console.log('📝 Message received from', socket.id, ':', data);
      
      // Broadcast to all clients in the general room
      io.to('general').emit('message', data);
      console.log('📤 Message broadcasted to general room');
    });

    // Handle user disconnect
    socket.on('disconnect', (reason) => {
      console.log('❌ User disconnected:', socket.id, 'Reason:', reason);
    });

    // Handle connection errors
    socket.on('error', (error) => {
      console.log('🚨 Socket error for', socket.id, ':', error);
    });
  });

  // Handle server-level errors
  io.engine.on('connection_error', (err) => {
    console.log('🚨 Connection error:', err.req, err.code, err.message, err.context);
  });

  httpServer
    .once('error', (err) => {
      console.error('❌ HTTP Server error:', err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`✅ Server ready on http://${hostname}:${port}`);
      console.log(`🔌 Socket.IO server running on default path`);
    });
});
