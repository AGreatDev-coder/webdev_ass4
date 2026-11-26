require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const adminRoutes = require('./routes/admin');
const setupChatSocket = require('./sockets/chatSocket');
const appEvents = require('./utils/eventEmitter');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS support
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Connect to Database
connectDB();

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/admin', adminRoutes);

// Health check / API status endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'Secure Connect and Communication Platform API',
    version: '1.0.0',
    status: 'healthy',
    endpoints: {
      auth: ['POST /api/auth/signup', 'POST /api/auth/login', 'GET /api/auth/me'],
      notes: ['POST /api/notes', 'GET /api/notes', 'GET /api/notes/:id', 'PUT /api/notes/:id', 'DELETE /api/notes/:id'],
      admin: ['GET /api/admin/users', 'GET /api/admin/notes', 'GET /api/admin/stats'],
      chat: 'Socket.IO on ws://localhost:5000'
    }
  });
});

// Setup Socket.IO Event Handlers
setupChatSocket(io);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]:', err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  server.listen(PORT, () => {
    // Exact log output format from Fig 3 of the lab sheet:
    console.log(`[server] listening on http://localhost:${PORT}`);
  });
}

module.exports = { app, server, io };
