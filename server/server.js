const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { config, logStartupDiagnostics } = require('./src/config/config');
const { requireAuth } = require('./src/middleware/auth');
const { restartAutoSyncScheduler } = require('./src/services/automationWorker');

const authRoutes = require('./src/routes/authRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const gmailRoutes = require('./src/routes/gmailRoutes');
const calendarRoutes = require('./src/routes/calendarRoutes');
const taskRoutes = require('./src/routes/taskRoutes');
const workflowRoutes = require('./src/routes/workflowRoutes');
const accountRoutes = require('./src/routes/accountRoutes');
const logRoutes = require('./src/routes/logRoutes');
const templateRoutes = require('./src/routes/templateRoutes');
const settingRoutes = require('./src/routes/settingRoutes');

const app = express();

// Middleware
const allowedOrigins = new Set([
  config.clientUrl,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Public routes
app.get('/', (req, res) => {
  res.json({
    service: 'AutoFlow AI API',
    status: 'running',
    mode: config.google.isConfigured ? 'live' : 'sandbox',
    features: ['gmail-summaries', 'interview-calendar-reminders', 'action-todo-tasks', 'ai-workflows'],
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    googleConfigured: config.google.isConfigured,
    aiConfigured: config.ai.isConfigured,
  });
});

app.use('/api/auth', authRoutes);

// Protected API routes
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/gmail', requireAuth, gmailRoutes);
app.use('/api/calendar', requireAuth, calendarRoutes);
app.use('/api/tasks', requireAuth, taskRoutes);
app.use('/api/workflows', requireAuth, workflowRoutes);
app.use('/api/accounts', requireAuth, accountRoutes);
app.use('/api/logs', requireAuth, logRoutes);
app.use('/api/templates', requireAuth, templateRoutes);
app.use('/api/settings', requireAuth, settingRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(config.port, () => {
  console.log(`AutoFlow AI server running on http://localhost:${config.port}`);
  logStartupDiagnostics();
  restartAutoSyncScheduler();
});
