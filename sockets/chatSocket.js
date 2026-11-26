const appEvents = require('../utils/eventEmitter');

const setupChatSocket = (io) => {
  io.on('connection', (socket) => {
    // Log matching format in Fig 3: User connected: <socket.id>
    console.log(`User connected: ${socket.id}`);

    // Track user display name and rooms
    let currentUsername = 'Anonymous';

    // Handle joining a room
    // Supports both object { room, username } and plain string "general"
    const handleJoin = (data) => {
      let room = 'general';
      if (typeof data === 'string') {
        room = data;
      } else if (data && typeof data === 'object') {
        room = data.room || 'general';
        if (data.username || data.user) {
          currentUsername = data.username || data.user;
        }
      }

      socket.join(room);
      // Exact format from Fig 3: <socket.id> joined room <room>
      console.log(`${socket.id} joined room ${room}`);

      // Notify the room
      io.to(room).emit('room_notice', {
        type: 'user_joined',
        message: `${currentUsername} joined room ${room}`,
        room,
        socketId: socket.id
      });
    };

    socket.on('joinRoom', handleJoin);
    socket.on('join_room', handleJoin);
    socket.on('join', handleJoin);

    // Handle chat messages
    const handleMessage = (data) => {
      let room = 'general';
      let user = currentUsername;
      let message = '';

      if (typeof data === 'string') {
        message = data;
      } else if (data && typeof data === 'object') {
        room = data.room || 'general';
        user = data.user || data.username || data.sender || currentUsername;
        message = data.text || data.message || data.content || '';
      }

      // Exact format from Fig 3: [<room>] <user>: <message>
      console.log(`[${room}] ${user}: ${message}`);

      // Emit through Node.js EventEmitter for event-driven logging/processing
      appEvents.emit('chat:message', { room, user, message });

      const payload = {
        room,
        user,
        message,
        timestamp: new Date().toISOString()
      };

      // Broadcast to everyone in the room (including sender)
      io.to(room).emit('message', payload);
      io.to(room).emit('chat_message', payload);
    };

    socket.on('chatMessage', handleMessage);
    socket.on('chat_message', handleMessage);
    socket.on('sendMessage', handleMessage);
    socket.on('message', handleMessage);

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};

module.exports = setupChatSocket;
