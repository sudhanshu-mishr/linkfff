require('dotenv').config();
const express = require('express');
const expressWs = require('express-ws');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const connectionRoutes = require('./routes/connections');
const messageRoutes = require('./routes/messages');
const stickerRoutes = require('./routes/stickers');
const postRoutes = require('./routes/posts');
const { wsHandler } = require('./utils/websocket');

const app = express();
expressWs(app);

const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allow React app to load
}));

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.CLIENT_URL || true
    : 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Static files
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/stickers', stickerRoutes);
app.use('/api/posts', postRoutes);

// WebSocket endpoint
app.ws('/ws', wsHandler);

// Serve React frontend (always, so Render works correctly)
const buildPath = path.join(__dirname, '../client/build');
const fs = require('fs');

if (fs.existsSync(buildPath)) {
  console.log('✅ Serving React build from:', buildPath);
  app.use(express.static(buildPath));
} else {
  console.error('❌ React build folder NOT found at:', buildPath);
  console.error('   Make sure build command ran: cd client && npm install && npm run build');
}

// All non-API routes serve the React app
app.get('*', (req, res) => {
  const indexPath = path.join(buildPath, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return res.status(500).send(
      '<h2>App not built.</h2><p>Build command did not run correctly. Check Render build logs.</p>'
    );
  }
  res.sendFile(indexPath);
});

// Connect to MongoDB and start server
mongoose.connect(process.env.MONGO_URL)
.then(() => {
  console.log('✅ Connected to MongoDB');
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err);
  process.exit(1);
});

module.exports = app;
