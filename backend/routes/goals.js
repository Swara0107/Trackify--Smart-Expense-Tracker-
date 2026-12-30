import express from 'express';
import { insert, find, updateById, deleteById, findById } from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Get goals
router.get('/', authMiddleware, (req, res) => {
  const goals = find('goals', g => g.userId === req.user.id);
  res.json(goals);
});

// Create a goal
router.post('/', authMiddleware, (req, res) => {
  const { name, targetAmount, currentAmount, category, deadline } = req.body;

  if (!name || targetAmount === undefined || !category || !deadline) {
    return res.status(400).json({ error: 'Please enter all fields: name, targetAmount, category, deadline' });
  }

  const parsedTarget = parseFloat(targetAmount);
  const parsedCurrent = parseFloat(currentAmount || 0);

  if (isNaN(parsedTarget) || parsedTarget <= 0) {
    return res.status(400).json({ error: 'Target amount must be a positive number' });
  }

  const newGoal = insert('goals', {
    userId: req.user.id,
    name,
    targetAmount: parsedTarget,
    currentAmount: isNaN(parsedCurrent) ? 0 : parsedCurrent,
    category,
    deadline,
    completed: parsedCurrent >= parsedTarget
  });

  res.status(201).json(newGoal);
});

// Update a goal (e.g. adding money)
router.put('/:id', authMiddleware, (req, res) => {
  const goal = findById('goals', req.params.id);
  if (!goal) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  if (goal.userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized to update this goal' });
  }

  const { name, targetAmount, currentAmount, category, deadline } = req.body;
  const updates = {};

  if (name !== undefined) updates.name = name;
  if (category !== undefined) updates.category = category;
  if (deadline !== undefined) updates.deadline = deadline;

  if (targetAmount !== undefined) {
    const parsedTarget = parseFloat(targetAmount);
    if (!isNaN(parsedTarget) && parsedTarget > 0) {
      updates.targetAmount = parsedTarget;
    }
  }

  if (currentAmount !== undefined) {
    const parsedCurrent = parseFloat(currentAmount);
    if (!isNaN(parsedCurrent) && parsedCurrent >= 0) {
      updates.currentAmount = parsedCurrent;
    }
  }

  // Recalculate completed status
  const finalTarget = updates.targetAmount !== undefined ? updates.targetAmount : goal.targetAmount;
  const finalCurrent = updates.currentAmount !== undefined ? updates.currentAmount : goal.currentAmount;
  updates.completed = finalCurrent >= finalTarget;

  const updatedGoal = updateById('goals', req.params.id, updates);
  res.json(updatedGoal);
});

// Delete a goal
router.delete('/:id', authMiddleware, (req, res) => {
  const goal = findById('goals', req.params.id);
  if (!goal) {
    return res.status(404).json({ error: 'Goal not found' });
  }

  if (goal.userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized to delete this goal' });
  }

  deleteById('goals', req.params.id);
  res.json({ success: true, message: 'Goal deleted successfully' });
});

export default router;
