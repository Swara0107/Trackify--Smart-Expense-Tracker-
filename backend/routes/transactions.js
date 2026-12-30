import express from 'express';
import { insert, find, deleteById, findById } from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Get all transactions for the user
router.get('/', authMiddleware, (req, res) => {
  const transactions = find('transactions', t => t.userId === req.user.id);
  // Sort by date descending
  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(transactions);
});

// Add a transaction
router.post('/', authMiddleware, (req, res) => {
  const { title, amount, type, category, date } = req.body;

  if (!title || amount === undefined || !type || !category || !date) {
    return res.status(400).json({ error: 'Please enter all fields: title, amount, type, category, date' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  if (type !== 'income' && type !== 'expense') {
    return res.status(400).json({ error: 'Type must be either "income" or "expense"' });
  }

  const newTransaction = insert('transactions', {
    userId: req.user.id,
    title,
    amount: parsedAmount,
    type,
    category,
    date
  });

  res.status(201).json(newTransaction);
});

// Delete a transaction
router.delete('/:id', authMiddleware, (req, res) => {
  const transaction = findById('transactions', req.params.id);
  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (transaction.userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized to delete this transaction' });
  }

  deleteById('transactions', req.params.id);
  res.json({ success: true, message: 'Transaction deleted successfully' });
});

export default router;
