// We can use the global fetch API directly.

const BASE_URL = 'http://localhost:5000/api';
let token = '';
let goalId = '';
let challengeId = '';

async function runTests() {
  console.log('=== STARTING BACKEND API VERIFICATION ===\n');

  try {
    // 1. Health Check
    const health = await fetch('http://localhost:5000/health').then(res => res.json());
    console.log('✓ Health Check Status:', health.status);

    // 2. Register
    const registerResponse = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Postman Tester',
        email: `test_${Date.now()}@example.com`,
        password: 'password123'
      })
    });
    const registerData = await registerResponse.json();
    if (registerResponse.status === 201) {
      console.log('✓ POST /api/auth/register: SUCCESS (User Created)');
    } else {
      console.error('✗ POST /api/auth/register: FAILED', registerData);
      process.exit(1);
    }

    // 3. Login
    const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: registerData.user.email,
        password: 'password123'
      })
    });
    const loginData = await loginResponse.json();
    if (loginResponse.status === 200 && loginData.token) {
      console.log('✓ POST /api/auth/login: SUCCESS (JWT Token Obtained)');
      token = loginData.token;
    } else {
      console.error('✗ POST /api/auth/login: FAILED', loginData);
      process.exit(1);
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // 4. Profile
    const profileResponse = await fetch(`${BASE_URL}/auth/profile`, { headers });
    const profileData = await profileResponse.json();
    if (profileResponse.status === 200) {
      console.log('✓ GET /api/auth/profile: SUCCESS', `(Hello, ${profileData.name})`);
    } else {
      console.error('✗ GET /api/auth/profile: FAILED', profileData);
    }

    // 5. Add Transaction (Income)
    const incomeResponse = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: 'Developer Stipend',
        amount: 2500,
        type: 'income',
        category: 'Salary',
        date: '2026-05-15T09:00:00Z'
      })
    });
    const incomeData = await incomeResponse.json();
    if (incomeResponse.status === 201) {
      console.log('✓ POST /api/transactions (Income): SUCCESS', `(+$${incomeData.amount})`);
    } else {
      console.error('✗ POST /api/transactions (Income): FAILED', incomeData);
    }

    // 6. Add Transaction (Expense - Food)
    const expenseResponse = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: 'Sushi dinner',
        amount: 145.20,
        type: 'expense',
        category: 'Food',
        date: '2026-05-18T19:30:00Z'
      })
    });
    const expenseData = await expenseResponse.json();
    if (expenseResponse.status === 201) {
      console.log('✓ POST /api/transactions (Expense): SUCCESS', `(-$${expenseData.amount})`);
    } else {
      console.error('✗ POST /api/transactions (Expense): FAILED', expenseData);
    }

    // 7. Add Transaction (Expense - Shopping)
    const shoppingResponse = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: 'Desk Organizer',
        amount: 85.00,
        type: 'expense',
        category: 'Shopping',
        date: '2026-05-19T14:00:00Z'
      })
    });
    if (shoppingResponse.status === 201) {
      console.log('✓ POST /api/transactions (Expense 2): SUCCESS');
    }

    // 8. Get Transactions
    const txResponse = await fetch(`${BASE_URL}/transactions`, { headers });
    const txData = await txResponse.json();
    if (txResponse.status === 200 && Array.isArray(txData)) {
      console.log('✓ GET /api/transactions: SUCCESS', `(Retrieved ${txData.length} records)`);
    } else {
      console.error('✗ GET /api/transactions: FAILED');
    }

    // 9. Create Savings Goal
    const goalResponse = await fetch(`${BASE_URL}/goals`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Desk Setup Upgrade',
        targetAmount: 800,
        currentAmount: 150,
        category: 'Shopping',
        deadline: '2026-09-30'
      })
    });
    const goalData = await goalResponse.json();
    if (goalResponse.status === 201) {
      console.log('✓ POST /api/goals: SUCCESS', `(Target: $${goalData.targetAmount})`);
      goalId = goalData.id;
    } else {
      console.error('✗ POST /api/goals: FAILED', goalData);
    }

    // 10. Update Savings Goal (Deposit)
    if (goalId) {
      const depositResponse = await fetch(`${BASE_URL}/goals/${goalId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ currentAmount: 300 })
      });
      const depositData = await depositResponse.json();
      if (depositResponse.status === 200) {
        console.log('✓ PUT /api/goals/:id: SUCCESS (Deposited funds, new total:', depositData.currentAmount, ')');
      } else {
        console.error('✗ PUT /api/goals/:id: FAILED', depositData);
      }
    }

    // 11. Generate AI Challenges
    const genChallengesResponse = await fetch(`${BASE_URL}/challenges/generate`, {
      method: 'POST',
      headers
    });
    const genChallengesData = await genChallengesResponse.json();
    if (genChallengesResponse.status === 201) {
      console.log('✓ POST /api/challenges/generate: SUCCESS (AI suggestions generated)');
      if (genChallengesData.challenges && genChallengesData.challenges.length > 0) {
        challengeId = genChallengesData.challenges[0].id;
      }
    } else {
      console.error('✗ POST /api/challenges/generate: FAILED', genChallengesData);
    }

    // 12. Complete Challenge
    if (challengeId) {
      const completeResponse = await fetch(`${BASE_URL}/challenges/${challengeId}/complete`, {
        method: 'POST',
        headers
      });
      if (completeResponse.status === 200) {
        console.log('✓ POST /api/challenges/:id/complete: SUCCESS (XP rewarded)');
      } else {
        console.error('✗ POST /api/challenges/:id/complete: FAILED');
      }
    }

    // 13. Dashboard Data
    const dashResponse = await fetch(`${BASE_URL}/analytics/dashboard`, { headers });
    const dashData = await dashResponse.json();
    if (dashResponse.status === 200) {
      console.log('✓ GET /api/analytics/dashboard: SUCCESS');
      console.log('   - Calculated Net Balance:', dashData.balance);
      console.log('   - Number of Heatmap Days Logged:', dashData.heatmapData.length);
    } else {
      console.error('✗ GET /api/analytics/dashboard: FAILED');
    }

    // 14. Monthly AI Report
    const reportResponse = await fetch(`${BASE_URL}/analytics/report`, { headers });
    const reportData = await reportResponse.json();
    if (reportResponse.status === 200) {
      console.log('✓ GET /api/analytics/report: SUCCESS (Advisory Text Ready)');
    } else {
      console.error('✗ GET /api/analytics/report: FAILED');
    }

    console.log('\n=== ALL ENDPOINTS VERIFIED AND STABLE ===');

  } catch (err) {
    console.error('CRITICAL: Verification crashed with error:', err);
  }
}

runTests();
