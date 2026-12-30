import express from 'express';
import { find, findOne } from '../db.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Get Dashboard Data
router.get('/dashboard', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const user = findOne('users', u => u.id === userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const transactions = find('transactions', t => t.userId === userId);

  let totalIncome = 0;
  let totalExpenses = 0;
  const categoryExpenses = {};
  const heatmapMap = {};

  transactions.forEach(t => {
    const amt = parseFloat(t.amount);
    const dateStr = t.date.split('T')[0]; // YYYY-MM-DD
    
    if (t.type === 'income') {
      totalIncome += amt;
    } else if (t.type === 'expense') {
      totalExpenses += amt;
      categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + amt;

      // Group for heatmap
      heatmapMap[dateStr] = (heatmapMap[dateStr] || 0) + amt;
    }
  });

  const balance = totalIncome - totalExpenses;
  const savings = totalIncome > totalExpenses ? totalIncome - totalExpenses : 0;

  // Format category breakdown
  const categoryBreakdown = Object.entries(categoryExpenses).map(([category, amount]) => {
    return {
      category,
      amount,
      percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0
    };
  }).sort((a, b) => b.amount - a.amount);

  // Format heatmap data
  const heatmapData = Object.entries(heatmapMap).map(([date, amount]) => {
    let status = 'green';
    if (amount >= 100) status = 'red';
    else if (amount >= 40) status = 'yellow';

    return {
      date,
      amount,
      status
    };
  });

  // Recent transactions (last 5)
  const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const recentTransactions = sortedTransactions.slice(0, 5);

  res.json({
    balance,
    totalIncome,
    totalExpenses,
    savings,
    monthlyBudget: user.monthlyBudget || 2000,
    categoryBreakdown,
    heatmapData,
    recentTransactions
  });
});

// Get AI Financial Report
router.get('/report', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const user = findOne('users', u => u.id === userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const transactions = find('transactions', t => t.userId === userId && t.type === 'expense');
  const incomes = find('transactions', t => t.userId === userId && t.type === 'income');

  let totalIncome = 0;
  incomes.forEach(i => totalIncome += parseFloat(i.amount));

  let totalExpenses = 0;
  const categoryExpenses = {};
  transactions.forEach(t => {
    const amt = parseFloat(t.amount);
    totalExpenses += amt;
    categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + amt;
  });

  const monthlyBudget = user.monthlyBudget || 2000;
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

  // Find primary spending category
  const sortedCats = Object.entries(categoryExpenses).sort((a, b) => b[1] - a[1]);
  const primaryCat = sortedCats.length > 0 ? sortedCats[0][0] : 'None';
  const primaryAmt = sortedCats.length > 0 ? sortedCats[0][1] : 0;

  const adviceList = [];
  let summaryText = '';

  if (totalExpenses > monthlyBudget) {
    summaryText += `ALERT: You have exceeded your monthly budget of $${monthlyBudget} by $${(totalExpenses - monthlyBudget).toFixed(2)}. `;
    adviceList.push(`Budget Overrun: You are spending more than your set budget. Consider pausing non-essential purchases immediately.`);
  } else {
    summaryText += `Congratulations! You are within your monthly budget of $${monthlyBudget}. You have $${(monthlyBudget - totalExpenses).toFixed(2)} remaining. `;
    adviceList.push(`Budget Health: You are staying within limits. Keep monitoring to finish the month strong.`);
  }

  if (savingsRate > 20) {
    adviceList.push(`Healthy Savings Rate: Your savings rate is ${savingsRate}%. This is excellent. Consider investing a portion of these savings.`);
  } else if (savingsRate > 0) {
    adviceList.push(`Low Savings Rate: Your savings rate is ${savingsRate}%. Aim to increase this to 20% by cutting small daily expenses.`);
  } else {
    adviceList.push(`Negative Cashflow: You are spending more than you earn this month. Review your subscriptions and dining habits immediately.`);
  }

  if (primaryCat === 'Food' && primaryAmt > 0) {
    adviceList.push(`Dining/Groceries Check: You spent $${primaryAmt.toFixed(2)} on Food, making it your highest expense. Planning your meals weekly can save you up to 30%.`);
  } else if (primaryCat === 'Shopping' && primaryAmt > 0) {
    adviceList.push(`Retail Spending: Shopping is your top spending category ($${primaryAmt.toFixed(2)}). Implement a "48-hour cooling-off rule" before buying gadgets or clothes.`);
  } else if (primaryCat !== 'None') {
    adviceList.push(`Expense Alert: Your primary expense this month is in the "${primaryCat}" category ($${primaryAmt.toFixed(2)}). Look for cost-cutting alternatives.`);
  }

  // Add a general financial health tip
  adviceList.push(`Emergency Fund Check: Ensure you have 3 to 6 months of living expenses saved in a high-yield account.`);

  const reportText = `### Monthly AI Financial Health Report for ${user.name}

**Overview:**
${summaryText}
- Total Income: $${totalIncome.toFixed(2)}
- Total Expenses: $${totalExpenses.toFixed(2)}
- Current Net Savings: $${(totalIncome - totalExpenses).toFixed(2)}
- Budget Utilization: ${monthlyBudget > 0 ? Math.round((totalExpenses / monthlyBudget) * 100) : 0}%
- Savings Rate: ${savingsRate}%

**AI Actionable Insights:**
${adviceList.map((adv, idx) => `${idx + 1}. ${adv}`).join('\n')}

**Report generated automatically on: ${new Date().toLocaleDateString()}**
`;

  res.json({
    adviceText: reportText,
    summary: {
      income: totalIncome,
      expenses: totalExpenses,
      budget: monthlyBudget,
      savingsRate,
      primaryCat,
      primaryAmt
    },
    adviceList
  });
});

export default router;
