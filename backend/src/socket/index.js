const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/auth');

function initializeSocket(io) {
  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, jwtSecret);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.email} (${socket.user.role})`);

    // Join role-based rooms
    socket.join(`role:${socket.user.role}`);
    socket.join(`user:${socket.user.id}`);

    // Request dashboard update
    socket.on('dashboard:refresh', () => {
      socket.emit('dashboard:update');
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.email}`);
    });
  });

  return io;
}

module.exports = { initializeSocket };
