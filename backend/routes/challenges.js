import express from 'express';
import { insert, find, updateById, findById } from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Get active challenges for user
router.get('/', authMiddleware, (req, res) => {
  const challenges = find('challenges', c => c.userId === req.user.id);
  res.json(challenges);
});

// AI Savings Challenge Generator
router.post('/generate', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const transactions = find('transactions', t => t.userId === userId && t.type === 'expense');

  // Calculate expenses by category
  const categories = {};
  let totalExpenses = 0;
  transactions.forEach(t => {
    categories[t.category] = (categories[t.category] || 0) + t.amount;
    totalExpenses += t.amount;
  });

  // Sort categories by expenditure
  const sortedCats = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const primaryExpenseCat = sortedCats.length > 0 ? sortedCats[0][0] : 'None';

  // Get current active challenges to avoid duplicates
  const currentChallenges = find('challenges', c => c.userId === userId && !c.completed);
  const activeTitles = currentChallenges.map(c => c.title);

  const potentialChallenges = [];

  // 1. Food category check
  if (primaryExpenseCat === 'Food' || (categories['Food'] && categories['Food'] / totalExpenses > 0.25)) {
    potentialChallenges.push({
      title: 'Home Cooking Hero',
      description: 'Prepare all your meals at home for the next 5 days. Limit restaurant visits to zero.',
      category: 'Food',
      difficulty: 'Medium',
      rewardXp: 250,
      targetDays: 5,
      currentProgress: 0,
      deadlineDays: 7
    });
    potentialChallenges.push({
      title: 'Coffee Brew Master',
      description: 'Brew your own coffee at home instead of visiting cafes for 5 consecutive days.',
      category: 'Food',
      difficulty: 'Easy',
      rewardXp: 120,
      targetDays: 5,
      currentProgress: 0,
      deadlineDays: 5
    });
  }

  // 2. Shopping check
  if (primaryExpenseCat === 'Shopping' || (categories['Shopping'] && categories['Shopping'] / totalExpenses > 0.20)) {
    potentialChallenges.push({
      title: 'Shopping Fast',
      description: 'Buy absolutely no non-essential items (clothing, gadgets, accessories) for 7 days.',
      category: 'Shopping',
      difficulty: 'Hard',
      rewardXp: 400,
      targetDays: 7,
      currentProgress: 0,
      deadlineDays: 7
    });
    potentialChallenges.push({
      title: 'Impulse Delay',
      description: 'Wait 48 hours before buying any non-essential item you want. Log the saved amounts!',
      category: 'Shopping',
      difficulty: 'Medium',
      rewardXp: 200,
      targetDays: 3,
      currentProgress: 0,
      deadlineDays: 10
    });
  }

  // 3. Entertainment check
  if (primaryExpenseCat === 'Entertainment' || (categories['Entertainment'] && categories['Entertainment'] / totalExpenses > 0.15)) {
    potentialChallenges.push({
      title: 'Free Entertainment Only',
      description: 'Find free local events, parks, or read books. Spend $0 on cinema, concerts, or gaming.',
      category: 'Entertainment',
      difficulty: 'Medium',
      rewardXp: 220,
      targetDays: 7,
      currentProgress: 0,
      deadlineDays: 7
    });
  }

  // 4. Default / General challenges
  potentialChallenges.push({
    title: 'No-Spend Weekend',
    description: 'Commit to spending $0 on non-essential needs on Saturday and Sunday.',
    category: 'Other',
    difficulty: 'Medium',
    rewardXp: 300,
    targetDays: 2,
    currentProgress: 0,
    deadlineDays: 3
  });

  potentialChallenges.push({
    title: 'Financial Centering',
    description: 'Log every single transaction immediately when they occur for 5 days straight.',
    category: 'Other',
    difficulty: 'Easy',
    rewardXp: 100,
    targetDays: 5,
    currentProgress: 0,
    deadlineDays: 5
  });

  potentialChallenges.push({
    title: 'Subscription Audit',
    description: 'Review all active recurring subscriptions and cancel at least one unused membership.',
    category: 'Bills',
    difficulty: 'Easy',
    rewardXp: 150,
    targetDays: 1,
    currentProgress: 0,
    deadlineDays: 3
  });

  // Filter out challenges that are already active
  const newPool = potentialChallenges.filter(pc => !activeTitles.includes(pc.title));

  // If pool is empty (all are active), just select from potentialChallenges
  const finalPool = newPool.length >= 3 ? newPool : potentialChallenges;

  // Pick up to 3 random challenges
  const shuffled = finalPool.sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, 3);

  // Insert into DB
  const savedChallenges = selected.map(challenge => {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + challenge.deadlineDays);

    return insert('challenges', {
      userId,
      title: challenge.title,
      description: challenge.description,
      category: challenge.category,
      difficulty: challenge.difficulty,
      rewardXp: challenge.rewardXp,
      targetDays: challenge.targetDays,
      currentProgress: challenge.currentProgress,
      deadline: deadline.toISOString(),
      completed: false
    });
  });

  res.status(201).json({
    message: 'AI savings challenges generated successfully',
    primarySpendingCategory: primaryExpenseCat,
    challenges: savedChallenges
  });
});

// Complete a challenge
router.post('/:id/complete', authMiddleware, (req, res) => {
  const challenge = findById('challenges', req.params.id);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found' });
  }

  if (challenge.userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const updated = updateById('challenges', req.params.id, {
    completed: true,
    currentProgress: challenge.targetDays
  });

  res.json({
    message: 'Challenge marked as completed!',
    challenge: updated
  });
});

export default router;
