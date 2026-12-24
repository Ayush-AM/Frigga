const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth.routes');
const aiRoutes = require('./routes/ai.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow Vite frontend origins and local tools like Postman (no origin header)
      callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

function healthPayload() {
  const dbReady = mongoose.connection.readyState === 1;
  return {
    status: 'ok',
    service: 'verdict-code-review-api',
    database: dbReady ? 'connected' : 'disconnected',
  };
}

app.get('/', (req, res) => {
  res.status(200).json(healthPayload());
});

app.get('/health', (req, res) => {
  res.status(200).json(healthPayload());
});

app.use('/auth', authRoutes);
app.use('/ai', aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
