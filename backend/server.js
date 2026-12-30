import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import goalRoutes from './routes/goals.js';
import challengeRoutes from './routes/challenges.js';
import analyticsRoutes from './routes/analytics.js';
import { readDB, writeDB } from './db.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/analytics', analyticsRoutes);

// Dev Database Web Admin routes
app.get('/api/admin/db', (req, res) => {
  try {
    const data = readDB();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read database file' });
  }
});

app.post('/api/admin/db/reset', (req, res) => {
  try {
    const emptyDB = { users: [], transactions: [], goals: [], challenges: [] };
    writeDB(emptyDB);
    res.json({ message: 'Database successfully reset to empty structures.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Start Server
app.listen(PORT, () => {
  console.log(`SET Backend Server running on port ${PORT}`);
});
