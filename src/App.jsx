import React, { useState, useEffect } from 'react';
import { 
  Wallet, TrendingUp, TrendingDown, Landmark, Plus, Trash2, 
  Calendar, Award, Target, FileText, LayoutDashboard, LogOut, 
  Search, RefreshCw, Download, ShieldAlert, Sparkles, User, CheckCircle, PlusCircle
} from 'lucide-react';
import './App.css';
import LogoImage from './assets/logo.png';

const API_BASE_URL = 'http://localhost:5000/api';

const NeuralLogo = () => (
  <svg viewBox="0 0 80 80" className="logo-mark" aria-hidden="true">
    <defs>
      <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#82aaff" />
        <stop offset="100%" stopColor="#d8b4fe" />
      </linearGradient>
    </defs>
    <rect x="28" y="18" width="24" height="10" rx="5" fill="url(#logoGrad)" />
    <rect x="36" y="28" width="8" height="34" rx="4" fill="url(#logoGrad)" />
    <path d="M20 30 H28" stroke="#82aaff" strokeWidth="3" strokeLinecap="round" />
    <path d="M52 30 H60" stroke="#d8b4fe" strokeWidth="3" strokeLinecap="round" />
    <circle cx="20" cy="30" r="3" fill="#7dd3fc" />
    <circle cx="60" cy="30" r="3" fill="#c084fc" />
    <path d="M20 30 V18" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
    <path d="M60 30 V18" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" />
    <path d="M24 18 Q32 8 40 18" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.78" />
    <path d="M40 18 Q48 8 56 18" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.78" />
  </svg>
);

function App() {
  // Navigation & Page views
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Auth state
  const [token, setToken] = useState(localStorage.getItem('set_token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('set_user')) || null);
  
  // Auth Form State
  const [isLoginView, setIsLoginView] = useState(true);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Dashboard / Shared API data
  const [dashboardData, setDashboardData] = useState({
    balance: 0,
    totalIncome: 0,
    totalExpenses: 0,
    savings: 0,
    monthlyBudget: 2000,
    categoryBreakdown: [],
    heatmapData: [],
    recentTransactions: []
  });
  
  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [report, setReport] = useState(null);
  
  // Modals state
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');

  // New Transaction Form state
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState('expense');
  const [txCategory, setTxCategory] = useState('Food');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);

  // New Goal Form state
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalCategory, setGoalCategory] = useState('Entertainment');
  const [goalDeadline, setGoalDeadline] = useState('');

  // Filters and search states
  const [txSearch, setTxSearch] = useState('');
  const [txCategoryFilter, setTxCategoryFilter] = useState('All');

  // Loading & server statuses
  const [isServerOnline, setIsServerOnline] = useState(true);
  const [isGeneratingChallenges, setIsGeneratingChallenges] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Heatmap month selection (allows navigating previous/next months)
  const [heatmapMonth, setHeatmapMonth] = useState(new Date());
  const changeHeatmapMonth = (offset) => {
    const y = heatmapMonth.getFullYear();
    const m = heatmapMonth.getMonth();
    setHeatmapMonth(new Date(y, m + offset, 1));
  };

  // Common Headers for API
  const getHeaders = () => {
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  };

  // Check Backend Server Health
  useEffect(() => {
    const checkServerHealth = async () => {
      try {
        const response = await fetch(`${API_BASE_URL.replace('/api', '')}/health`);
        if (response.ok) {
          setIsServerOnline(true);
        } else {
          setIsServerOnline(false);
        }
      } catch (err) {
        setIsServerOnline(false);
      }
    };
    checkServerHealth();
    // Recheck every 15 seconds
    const interval = setInterval(checkServerHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Dashboard and Context Data
  const fetchData = async () => {
    if (!token) return;
    try {
      // 1. Dashboard
      const dashRes = await fetch(`${API_BASE_URL}/analytics/dashboard`, { headers: getHeaders() });
      if (dashRes.ok) {
        const data = await dashRes.json();
        setDashboardData(data);
      } else if (dashRes.status === 401) {
        handleLogout();
        return;
      }

      // 2. Full Transactions list
      const txRes = await fetch(`${API_BASE_URL}/transactions`, { headers: getHeaders() });
      if (txRes.ok) {
        const data = await txRes.json();
        setTransactions(data);
      }

      // 3. Goals
      const goalRes = await fetch(`${API_BASE_URL}/goals`, { headers: getHeaders() });
      if (goalRes.ok) {
        const data = await goalRes.json();
        setGoals(data);
      }

      // 4. Challenges
      const challengeRes = await fetch(`${API_BASE_URL}/challenges`, { headers: getHeaders() });
      if (challengeRes.ok) {
        const data = await challengeRes.json();
        setChallenges(data);
      }
    } catch (err) {
      console.error('Error fetching dashboard details:', err);
    }
  };

  // Re-fetch when token or tab updates
  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token, activeTab]);

  // Auth Submit Handlers
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (isLoginView) {
      // Login
      if (!authEmail || !authPassword) {
        setAuthError('Please fill in email and password.');
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: authEmail, password: authPassword })
        });
        const data = await res.json();
        if (res.ok) {
          localStorage.setItem('set_token', data.token);
          localStorage.setItem('set_user', JSON.stringify(data.user));
          setToken(data.token);
          setUser(data.user);
          setActiveTab('dashboard');
        } else {
          setAuthError(data.error || 'Login failed');
        }
      } catch (err) {
        setAuthError('Unable to connect to the server.');
      }
    } else {
      // Register
      if (!authName || !authEmail || !authPassword) {
        setAuthError('Please fill in all registration fields.');
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: authName, email: authEmail, password: authPassword })
        });
        const data = await res.json();
        if (res.ok) {
          localStorage.setItem('set_token', data.token);
          localStorage.setItem('set_user', JSON.stringify(data.user));
          setToken(data.token);
          setUser(data.user);
          setActiveTab('dashboard');
        } else {
          setAuthError(data.error || 'Registration failed');
        }
      } catch (err) {
        setAuthError('Unable to connect to the server.');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('set_token');
    localStorage.removeItem('set_user');
    setToken(null);
    setUser(null);
    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
  };

  const handleScrollToSection = (sectionId) => (e) => {
    e.preventDefault();
    const section = document.getElementById(sectionId);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Transaction Operations
  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!txTitle || !txAmount || !txCategory || !txDate) {
      alert('Please fill in all transaction fields.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/transactions`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          title: txTitle,
          amount: parseFloat(txAmount),
          type: txType,
          category: txCategory,
          date: new Date(txDate).toISOString()
        })
      });

      if (res.ok) {
        setIsTxModalOpen(false);
        setTxTitle('');
        setTxAmount('');
        setTxType('expense');
        setTxCategory('Food');
        setTxDate(new Date().toISOString().split('T')[0]);
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to add transaction');
      }
    } catch (err) {
      alert('Network error adding transaction');
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/transactions/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('Failed to delete transaction');
      }
    } catch (err) {
      alert('Network error deleting transaction');
    }
  };

  // Goal Operations
  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!goalName || !goalTarget || !goalDeadline) {
      alert('Please enter name, target, and deadline.');
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/goals`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          name: goalName,
          targetAmount: parseFloat(goalTarget),
          currentAmount: parseFloat(goalCurrent || 0),
          category: goalCategory,
          deadline: goalDeadline
        })
      });
      if (res.ok) {
        setIsGoalModalOpen(false);
        setGoalName('');
        setGoalTarget('');
        setGoalCurrent('');
        setGoalDeadline('');
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to add savings goal');
      }
    } catch (err) {
      alert('Network error creating goal');
    }
  };

  const handleDepositGoal = async (e) => {
    e.preventDefault();
    if (!depositAmount || isNaN(parseFloat(depositAmount))) {
      alert('Please enter a valid deposit amount.');
      return;
    }

    const goal = goals.find(g => g.id === selectedGoalId);
    if (!goal) return;

    const newAmount = parseFloat(goal.currentAmount || 0) + parseFloat(depositAmount);

    try {
      const res = await fetch(`${API_BASE_URL}/goals/${selectedGoalId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ currentAmount: newAmount })
      });
      if (res.ok) {
        setIsDepositModalOpen(false);
        setDepositAmount('');
        setSelectedGoalId(null);
        fetchData();
      } else {
        alert('Failed to save deposit');
      }
    } catch (err) {
      alert('Network error deposit');
    }
  };

  const handleDeleteGoal = async (id) => {
    if (!confirm('Delete this goal?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/goals/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      alert('Network error deleting goal');
    }
  };

  // AI Saving Challenge Operations
  const handleGenerateChallenges = async () => {
    setIsGeneratingChallenges(true);
    try {
      const res = await fetch(`${API_BASE_URL}/challenges/generate`, {
        method: 'POST',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('Error generating challenges');
      }
    } catch (err) {
      alert('Failed to connect to AI engine');
    } finally {
      setIsGeneratingChallenges(false);
    }
  };

  const handleCompleteChallenge = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/challenges/${id}/complete`, {
        method: 'POST',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      alert('Error completing challenge');
    }
  };

  // Fetch AI Monthly Report
  const fetchMonthlyReport = async () => {
    setIsGeneratingReport(true);
    setReport(null);
    try {
      const res = await fetch(`${API_BASE_URL}/analytics/report`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      } else {
        alert('Failed to generate report');
      }
    } catch (err) {
      alert('Server error generating report');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Download AI Report as text file
  const downloadReportText = () => {
    if (!report) return;
    const element = document.createElement("a");
    const file = new Blob([report.adviceText], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `SET_Monthly_AI_Report_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Filtered transactions for Transactions View
  const getFilteredTransactions = () => {
    return transactions.filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(txSearch.toLowerCase()) || 
                            t.category.toLowerCase().includes(txSearch.toLowerCase());
      const matchesCategory = txCategoryFilter === 'All' || t.category === txCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  };

  // Render Spending Calendar Heatmap Boxes for selected month
  const renderHeatmapGrid = () => {
    const year = heatmapMonth.getFullYear();
    const month = heatmapMonth.getMonth(); // 0-based
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const gridDays = [];

    // Create dates and map spending amounts
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const expenseOnDay = dashboardData.heatmapData.find(item => item.date === dateStr);
      const amount = expenseOnDay ? expenseOnDay.amount : 0;
      const status = expenseOnDay ? expenseOnDay.status : 'empty';

      gridDays.push(
        <div 
          key={day} 
          className={`heatmap-day ${status}`}
          title={`Date: ${dateStr}\nSpent: $${amount.toFixed(2)}`}
        >
          <span>{day}</span>
          {amount > 0 && <span className="heatmap-day-amount">${Math.round(amount)}</span>}
        </div>
      );
    }
    return gridDays;
  };

  // If user is not logged in, show Landing Page with Auth Modal
  if (!token) {
    return (
      <div className="landing-page">
        {/* Background Effects */}
        <div className="bg-effects">
          <div className="bg-orb bg-orb-1"></div>
          <div className="bg-orb bg-orb-2"></div>
          <div className="bg-orb bg-orb-3"></div>
          <div className="bg-grid-overlay"></div>
          <div className="bg-particles">
            {[...Array(20)].map((_, i) => (
              <div key={i} className="particle" style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 6}s`,
                animationDuration: `${4 + Math.random() * 6}s`
              }}></div>
            ))}
          </div>
        </div>

        {/* Floating Navbar */}
        <nav className="landing-nav">
          <div className="nav-logo">
            <div className="logo-icon"><img src={LogoImage} alt="Trackify" /></div>
            <span className="logo-text gradient-text">Trackify</span>
          </div>
          <div className="nav-center">
            <button type="button" className="nav-link" onClick={handleScrollToSection('features')}>Features</button>
            <button type="button" className="nav-link" onClick={handleScrollToSection('how-it-works')}>How It Works</button>
            <button type="button" className="nav-link" onClick={handleScrollToSection('challenges')}>Challenges</button>
          </div>
          <button className="btn-primary btn-glow nav-cta" onClick={() => { setIsLoginView(false); setShowAuthModal(true); }}>
            Get Started
          </button>
        </nav>

        {/* Hero Section */}
        <header className="landing-hero">
          <div className="hero-text-section">
            <div className="hero-badge">
              <span className="badge-glow"></span>
              ⚡ AI-Powered Savings Intelligence
            </div>
            <h1 className="hero-heading">
              Financial Discipline,<br />
              <span className="gradient-text-accent">Engineered by AI.</span>
            </h1>
            <p className="hero-subtext">
              Track spending habits, complete smart saving challenges, and improve financial discipline with AI-powered insights.
            </p>
            <div className="hero-buttons">
              <button className="btn-primary btn-glow btn-hero" onClick={() => { setIsLoginView(false); setShowAuthModal(true); }}>
                Get Started Free <Sparkles size={16} />
              </button>
              <button className="btn-secondary btn-hero" onClick={handleScrollToSection('how-it-works')}>
                <span>How It Works</span>
              </button>
            </div>
          </div>

          {/* Floating Anti-Gravity Dashboard */}
          <div className="hero-visual-section">
            <div className="floating-dashboard">
              {/* Net Worth Card - Top Left */}
              <div className="float-card card-networth">
                <div className="float-card-inner glass-panel">
                  <div className="float-card-label">Net Worth</div>
                  <div className="float-card-value neon-purple">$12,480</div>
                  <div className="float-card-change positive">+12.4% ↑</div>
                </div>
              </div>

              {/* Challenge Card - Top Right */}
              <div className="float-card card-challenge">
                <div className="float-card-inner glass-panel">
                  <div className="float-card-icon">🎯</div>
                  <div className="float-card-label">Active Challenge</div>
                  <div className="float-card-value neon-blue">No Takeout Week</div>
                  <div className="mini-progress">
                    <div className="mini-progress-bar" style={{ width: '65%' }}></div>
                  </div>
                  <div className="float-card-sub">5/7 days complete</div>
                </div>
              </div>

              {/* Analytics Card - Center */}
              <div className="float-card card-analytics">
                <div className="float-card-inner glass-panel">
                  <div className="float-card-label">Monthly Spending</div>
                  <div className="mini-chart">
                    <div className="chart-bar" style={{ height: '40%' }}></div>
                    <div className="chart-bar" style={{ height: '65%' }}></div>
                    <div className="chart-bar" style={{ height: '35%' }}></div>
                    <div className="chart-bar active" style={{ height: '80%' }}></div>
                    <div className="chart-bar" style={{ height: '55%' }}></div>
                    <div className="chart-bar" style={{ height: '45%' }}></div>
                    <div className="chart-bar" style={{ height: '70%' }}></div>
                  </div>
                  <div className="float-card-value neon-purple">$2,340</div>
                </div>
              </div>

              {/* Savings Ring - Bottom Left */}
              <div className="float-card card-savings">
                <div className="float-card-inner glass-panel">
                  <div className="savings-ring">
                    <svg viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                      <circle cx="40" cy="40" r="32" fill="none" stroke="url(#ring-gradient)" strokeWidth="6"
                        strokeDasharray="201" strokeDashoffset="60" strokeLinecap="round"
                        style={{ filter: 'drop-shadow(0 0 6px rgba(138,75,243,0.6))' }} />
                      <defs>
                        <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" />
                          <stop offset="100%" stopColor="var(--secondary)" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="ring-text">72%</div>
                  </div>
                  <div className="float-card-label">Savings Goal</div>
                </div>
              </div>

              {/* Mini Heatmap - Bottom Center */}
              <div className="float-card card-heatmap">
                <div className="float-card-inner glass-panel">
                  <div className="float-card-label">Spending Heatmap</div>
                  <div className="mini-heatmap-grid">
                    {[...Array(28)].map((_, i) => {
                      const types = ['green', 'green', 'yellow', 'red', 'green', 'purple', 'green'];
                      return <div key={i} className={`hm-cell ${types[i % 7]}`}></div>;
                    })}
                  </div>
                </div>
              </div>

              {/* AI Notification - Floating Badge */}
              <div className="float-card card-notification">
                <div className="float-card-inner glass-panel notification-glow">
                  <span className="notif-icon">🎯</span>
                  <span className="notif-text">Challenge Completed!</span>
                  <span className="notif-badge">+50 XP</span>
                </div>
              </div>

              {/* Category Breakdown - Small */}
              <div className="float-card card-categories">
                <div className="float-card-inner glass-panel">
                  <div className="float-card-label">Top Expenses</div>
                  <div className="cat-list">
                    <div className="cat-item"><span className="cat-dot food"></span>Food <span className="cat-pct">34%</span></div>
                    <div className="cat-item"><span className="cat-dot transport"></span>Travel <span className="cat-pct">22%</span></div>
                    <div className="cat-item"><span className="cat-dot entertainment"></span>Fun <span className="cat-pct">18%</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Features Section - Bento Grid */}
        <section className="features-section" id="features">
          <div className="landing-section-title">
            <h2>Built for <span className="gradient-text-accent">Financial Mastery</span></h2>
            <p>Next-gen tools that make money management feel effortless.</p>
          </div>

          <div className="bento-grid">
            <div className="bento-card bento-large glass-panel-interactive">
              <div className="bento-icon"><Sparkles size={28} /></div>
              <h3>AI Savings Challenges</h3>
              <p>Our intelligence engine scans spending patterns and deploys tailored weekly savings missions.</p>
              <div className="bento-preview">
                <div className="preview-challenge">
                  <div className="preview-challenge-header">
                    <span>🔥 No Online Shopping</span>
                    <span className="preview-badge">Hard</span>
                  </div>
                  <div className="mini-progress"><div className="mini-progress-bar" style={{ width: '40%' }}></div></div>
                </div>
              </div>
            </div>

            <div className="bento-card bento-tall glass-panel-interactive">
              <div className="bento-icon"><Calendar size={28} /></div>
              <h3>Heatmap Analytics</h3>
              <p>Color-coded calendar grids visualize spending velocity.</p>
              <div className="bento-preview">
                <div className="mini-heatmap-grid bento-heatmap">
                  {[...Array(21)].map((_, i) => {
                    const types = ['green', 'yellow', 'green', 'red', 'green', 'green', 'purple'];
                    return <div key={i} className={`hm-cell ${types[i % 7]}`}></div>;
                  })}
                </div>
              </div>
            </div>

            <div className="bento-card glass-panel-interactive">
              <div className="bento-icon"><TrendingUp size={28} /></div>
              <h3>Smart Budget Tracking</h3>
              <p>Real-time insights across every category of your financial life.</p>
            </div>

            <div className="bento-card glass-panel-interactive">
              <div className="bento-icon"><Target size={28} /></div>
              <h3>Financial Discipline</h3>
              <p>Goal-based savings meters and automated progress tracking.</p>
            </div>
          </div>
        </section>

        {/* AI Challenge Showcase */}
        <section className="challenge-showcase-section" id="challenges">
          <div className="landing-section-title">
            <h2>AI-Powered <span className="gradient-text-accent">Savings Challenges</span></h2>
            <p>Smart challenges adapted to your spending patterns.</p>
          </div>

          <div className="challenge-showcase-grid">
            <div className="showcase-card glass-panel-interactive">
              <div className="showcase-header">
                <span className="showcase-emoji">🛒</span>
                <span className="difficulty-badge hard">Hard</span>
              </div>
              <h4>No online shopping for 7 days</h4>
              <p>Break the impulse buying cycle and save more.</p>
              <div className="showcase-progress">
                <div className="mini-progress"><div className="mini-progress-bar neon-red" style={{ width: '28%' }}></div></div>
                <span>2/7 days</span>
              </div>
            </div>

            <div className="showcase-card glass-panel-interactive featured">
              <div className="showcase-header">
                <span className="showcase-emoji">💰</span>
                <span className="difficulty-badge medium">Medium</span>
              </div>
              <h4>Save ₹100 daily this week</h4>
              <p>Build micro-saving habits that compound over time.</p>
              <div className="showcase-progress">
                <div className="mini-progress"><div className="mini-progress-bar neon-green" style={{ width: '71%' }}></div></div>
                <span>5/7 days</span>
              </div>
              <div className="showcase-badge-completed">
                <CheckCircle size={14} /> Almost there!
              </div>
            </div>

            <div className="showcase-card glass-panel-interactive">
              <div className="showcase-header">
                <span className="showcase-emoji">🎯</span>
                <span className="difficulty-badge easy">Easy</span>
              </div>
              <h4>Weekend spending under ₹500</h4>
              <p>Control weekend splurges and stay on budget.</p>
              <div className="showcase-progress">
                <div className="mini-progress"><div className="mini-progress-bar neon-blue" style={{ width: '100%' }}></div></div>
                <span>Completed!</span>
              </div>
              <div className="showcase-badge-completed success">
                <CheckCircle size={14} /> +75 XP Earned
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="how-it-works-section" id="how-it-works">
          <div className="how-it-works-container">
            <div className="landing-section-title">
              <h2>How <span className="gradient-text-accent">Trackify</span> Works</h2>
              <p>Turn everyday spending into smarter financial habits with AI-powered insights.</p>
            </div>

            <div className="timeline-layout">
              <div className="timeline-line"></div>

              <div className="timeline-card left glass-panel-interactive">
                <div className="step-chip">Step 1</div>
                <div className="step-heading">
                  <span className="step-emoji">💸</span>
                  <div>
                    <h4>Track Every Expense</h4>
                    <p className="timeline-subtitle">Track Spending</p>
                  </div>
                </div>
                <p>Log spending across categories like food, shopping, travel, and bills.</p>
                <div className="timeline-visual timeline-visual-1">
                  <div className="visual-group">
                    <div className="visual-card small">
                      <span>Expense cards</span>
                    </div>
                    <div className="visual-card small">
                      <span>Add transaction popup</span>
                    </div>
                  </div>
                  <div className="visual-pie"></div>
                </div>
              </div>

              <div className="timeline-card right glass-panel-interactive">
                <div className="step-chip">Step 2</div>
                <div className="step-heading">
                  <span className="step-emoji">🤖</span>
                  <div>
                    <h4>AI Understands Your Patterns</h4>
                    <p className="timeline-subtitle">AI Analyzes Habits</p>
                  </div>
                </div>
                <p>Trackify analyzes your spending behavior and identifies unhealthy financial habits.</p>
                <div className="timeline-visual timeline-visual-2">
                  <div className="visual-graph"></div>
                  <div className="visual-small-grid">
                    <div className="grid-cell green"></div>
                    <div className="grid-cell yellow"></div>
                    <div className="grid-cell green"></div>
                    <div className="grid-cell purple"></div>
                  </div>
                  <div className="ai-popup">
                    <span>“You spend more on weekends.”</span>
                  </div>
                </div>
              </div>

              <div className="timeline-card left glass-panel-interactive">
                <div className="step-chip">Step 3</div>
                <div className="step-heading">
                  <span className="step-emoji">🎯</span>
                  <div>
                    <h4>Receive Smart Saving Challenges</h4>
                    <p className="timeline-subtitle">Complete Challenges</p>
                  </div>
                </div>
                <p>Get personalized AI-generated challenges to improve saving discipline.</p>
                <div className="timeline-visual timeline-visual-3">
                  <div className="challenge-card">
                    <div className="challenge-title">🔥 No online shopping for 5 days</div>
                    <div className="challenge-progress">
                      <span>Progress: 2/5</span>
                      <div className="mini-progress"><div className="mini-progress-bar" style={{ width: '40%' }}></div></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="timeline-card right glass-panel-interactive">
                <div className="step-chip">Step 4</div>
                <div className="step-heading">
                  <span className="step-emoji">📈</span>
                  <div>
                    <h4>Improve Financial Discipline</h4>
                    <p className="timeline-subtitle">Build Better Habits</p>
                  </div>
                </div>
                <p>Visualize growth through savings streaks, heatmaps, and progress tracking.</p>
                <div className="timeline-visual timeline-visual-4">
                  <div className="visual-ring"></div>
                  <div className="visual-heatmap-grid">
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className={`heatmap-block ${i % 3 === 0 ? 'green' : 'pulse'}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="ai-insight-panel glass-panel">
              <div className="insight-label">💡 AI Insight:</div>
              <p>You reduced unnecessary spending by 18% this month.</p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="cta-section">
          <div className="cta-card-floating">
            <div className="cta-glow"></div>
            <h2>Build Smarter <span className="gradient-text-accent">Financial Habits.</span></h2>
            <p>
              Join thousands of users mastering their money with AI-powered challenges and real-time analytics.
            </p>
            <button className="btn-primary btn-glow btn-hero" onClick={() => { setIsLoginView(false); setShowAuthModal(true); }}>
              Get Started Free <Sparkles size={16} />
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer className="landing-footer">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="logo-icon"><img src={LogoImage} alt="Trackify" /></div>
              <span className="logo-text gradient-text">Trackify</span>
            </div>
            <div className="footer-copy">
              © 2026 Trackify. Engineered with React & Express.
            </div>
          </div>
        </footer>

        {/* Authentication Modal Overlay */}
        {showAuthModal && (
          <div className="auth-modal-overlay">
            <div className="auth-container glass-panel" style={{ position: 'relative' }}>
              <button 
                className="modal-close" 
                style={{ position: 'absolute', right: '20px', top: '16px' }}
                onClick={() => setShowAuthModal(false)}
              >
                &times;
              </button>
              
              <div className="auth-logo">
                <div className="logo-icon"><img src={LogoImage} alt="Trackify" /></div>
                <span className="logo-text gradient-text">SET Expense Tracker</span>
              </div>
              
              <div className="auth-header">
                <h2>{isLoginView ? 'Welcome Back' : 'Create Account'}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {isLoginView ? 'Log in to track your financial discipline' : 'Start your smart expense analytics today'}
                </p>
              </div>

              {authError && <div className="auth-error">{authError}</div>}

              <div className="auth-tabs">
                <div 
                  className={`auth-tab ${isLoginView ? 'active' : ''}`}
                  onClick={() => { setIsLoginView(true); setAuthError(''); }}
                >
                  Sign In
                </div>
                <div 
                  className={`auth-tab ${!isLoginView ? 'active' : ''}`}
                  onClick={() => { setIsLoginView(false); setAuthError(''); }}
                >
                  Register
                </div>
              </div>

              <form onSubmit={handleAuthSubmit}>
                {!isLoginView && (
                  <div className="auth-form-group">
                    <label>Name</label>
                    <input 
                      type="text" 
                      className="glass-input" 
                      placeholder="John Doe"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="auth-form-group">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    className="glass-input" 
                    placeholder="john@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="auth-form-group">
                  <label>Password</label>
                  <input 
                    type="password" 
                    className="glass-input" 
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '12px' }}>
                  {isLoginView ? 'Log In' : 'Register Account'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Active user Dashboard View
  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon"><img src={LogoImage} alt="Trackify" /></div>
          <span className="logo-text gradient-text">Trackify</span>
        </div>

        <nav className="sidebar-nav">
          <div 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            <Landmark size={20} />
            <span>Transactions</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'challenges' ? 'active' : ''}`}
            onClick={() => setActiveTab('challenges')}
          >
            <Award size={20} />
            <span>AI Challenges</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'heatmap' ? 'active' : ''}`}
            onClick={() => setActiveTab('heatmap')}
          >
            <Calendar size={20} />
            <span>Spending Heatmap</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'goals' ? 'active' : ''}`}
            onClick={() => setActiveTab('goals')}
          >
            <Target size={20} />
            <span>Savings Goals</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'report' ? 'active' : ''}`}
            onClick={() => { setActiveTab('report'); fetchMonthlyReport(); }}
          >
            <FileText size={20} />
            <span>AI Monthly Report</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              <User size={18} />
            </div>
            <div className="user-details">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-email">{user?.email || 'user@example.com'}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-secondary" style={{ width: '100%', padding: '10px 16px', gap: '8px' }}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="main-content">
        <header className="content-header">
          <div className="header-title-section">
            <h1>
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'transactions' && 'Transaction Ledger'}
              {activeTab === 'challenges' && 'AI Savings Challenges'}
              {activeTab === 'heatmap' && 'Calendar Spending Heatmap'}
              {activeTab === 'goals' && 'Savings Goals'}
              {activeTab === 'report' && 'AI Monthly Report'}
            </h1>
            <p>
              {activeTab === 'dashboard' && 'Real-time financial status and spending dynamics'}
              {activeTab === 'transactions' && 'Add and manage your deposits, expenses, and log history'}
              {activeTab === 'challenges' && 'Automated money-saving goals based on your transactions'}
              {activeTab === 'heatmap' && 'Visual distribution of daily expenditure thresholds'}
              {activeTab === 'goals' && 'Track progress towards your long-term savings goals'}
              {activeTab === 'report' && 'Actionable, data-backed financial health advice'}
            </p>
          </div>

          <div className="header-actions">
            <div className={`status-badge ${!isServerOnline ? 'error' : ''}`}>
              <div className="status-dot"></div>
              <span>{isServerOnline ? 'API Connected' : 'Connection Error'}</span>
            </div>
          </div>
        </header>

        {/* 1. DASHBOARD PAGE */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Metric Cards Grid */}
            <div className="metrics-grid">
              <div className="metric-card balance glass-panel">
                <div className="metric-header">
                  <span>Net Balance</span>
                  <div className="metric-icon"><Wallet size={16} /></div>
                </div>
                <div className="metric-value">${(dashboardData.balance || 0).toFixed(2)}</div>
                <div className="metric-subtext">Overall financial net worth</div>
              </div>

              <div className="metric-card income glass-panel">
                <div className="metric-header">
                  <span>Total Income</span>
                  <div className="metric-icon"><TrendingUp size={16} /></div>
                </div>
                <div className="metric-value" style={{ color: 'var(--success)' }}>
                  +${(dashboardData.totalIncome || 0).toFixed(2)}
                </div>
                <div className="metric-subtext">Cumulative deposits logged</div>
              </div>

              <div className="metric-card expense glass-panel">
                <div className="metric-header">
                  <span>Total Expenses</span>
                  <div className="metric-icon"><TrendingDown size={16} /></div>
                </div>
                <div className="metric-value" style={{ color: 'var(--danger)' }}>
                  -${(dashboardData.totalExpenses || 0).toFixed(2)}
                </div>
                <div className="metric-subtext">Cumulative spending logged</div>
              </div>

              <div className="metric-card savings glass-panel">
                <div className="metric-header">
                  <span>Total Savings</span>
                  <div className="metric-icon"><Landmark size={16} /></div>
                </div>
                <div className="metric-value" style={{ color: 'var(--secondary)' }}>
                  ${(dashboardData.savings || 0).toFixed(2)}
                </div>
                <div className="metric-subtext">Current month net cash flow</div>
              </div>
            </div>

            {/* Dashboard Visual Layout */}
            <div className="dashboard-grid">
              {/* Recent Transactions */}
              <div className="glass-panel" style={{ padding: '24px' }}>
                <div className="dashboard-panel-header">
                  <h2>Recent Log Ledger</h2>
                  <button onClick={() => setIsTxModalOpen(true)} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                    <Plus size={16} /> Add Transaction
                  </button>
                </div>
                
                <div className="table-container">
                  {dashboardData.recentTransactions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                      No recent transactions. Add one to see it here!
                    </div>
                  ) : (
                    <table className="transactions-table">
                      <thead>
                        <tr>
                          <th>Details</th>
                          <th>Category</th>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData.recentTransactions.map(tx => (
                          <tr key={tx.id}>
                            <td style={{ fontWeight: '600' }}>{tx.title}</td>
                            <td><span className="badge category">{tx.category}</span></td>
                            <td>{new Date(tx.date).toLocaleDateString()}</td>
                            <td>
                              <span className={`badge ${tx.type === 'income' ? 'income' : 'expense'}`}>
                                {tx.type.toUpperCase()}
                              </span>
                            </td>
                            <td style={{ fontWeight: '700', color: tx.type === 'income' ? 'var(--success)' : 'var(--danger)' }}>
                              {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Expense Category Breakdown */}
              <div className="glass-panel" style={{ padding: '24px' }}>
                <div className="dashboard-panel-header">
                  <h2>Expenditure Breakdown</h2>
                </div>
                
                {dashboardData.categoryBreakdown.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    No expense data logged yet.
                  </div>
                ) : (
                  <div className="category-progress-list">
                    {dashboardData.categoryBreakdown.map((item, idx) => (
                      <div key={idx} className="category-progress-item">
                        <div className="category-progress-info">
                          <span className="category-progress-name">{item.category}</span>
                          <span className="category-progress-amount">${item.amount.toFixed(2)} ({item.percentage}%)</span>
                        </div>
                        <div className="category-progress-bar-bg">
                          <div 
                            className="category-progress-bar-fill" 
                            style={{ 
                              width: `${item.percentage}%`,
                              background: `hsl(${(180 + (idx * 45)) % 360}, 80%, 60%)`
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. TRANSACTIONS PAGE */}
        {activeTab === 'transactions' && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div className="filter-bar">
              <div className="filter-inputs">
                <div style={{ position: 'relative', flexGrow: 1 }}>
                  <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    className="glass-input" 
                    placeholder="Search logs..." 
                    style={{ paddingLeft: '40px' }}
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                  />
                </div>

                <select 
                  className="glass-input glass-select"
                  style={{ width: '180px' }}
                  value={txCategoryFilter}
                  onChange={(e) => setTxCategoryFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  <option value="Food">Food</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Travel">Travel</option>
                  <option value="Bills">Bills</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Education">Education</option>
                  <option value="Salary">Salary</option>
                  <option value="Investment">Investment</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <button onClick={() => setIsTxModalOpen(true)} className="btn-primary">
                <Plus size={18} /> Add Transaction
              </button>
            </div>

            <div className="table-container">
              {getFilteredTransactions().length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                  No transactions match your filters.
                </div>
              ) : (
                <table className="transactions-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredTransactions().map(tx => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: '600' }}>{tx.title}</td>
                        <td><span className="badge category">{tx.category}</span></td>
                        <td>{new Date(tx.date).toLocaleDateString()}</td>
                        <td>
                          <span className={`badge ${tx.type === 'income' ? 'income' : 'expense'}`}>
                            {tx.type.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ fontWeight: '700', color: tx.type === 'income' ? 'var(--success)' : 'var(--danger)' }}>
                          {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button onClick={() => handleDeleteTransaction(tx.id)} className="action-btn" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* 3. AI CHALLENGES PAGE */}
        {activeTab === 'challenges' && (
          <div>
            <div className="glass-panel" style={{ padding: '32px', marginBottom: '32px', textAlign: 'center' }}>
              <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                <Sparkles size={40} style={{ color: 'var(--secondary)', marginBottom: '16px' }} />
                <h2 style={{ fontSize: '1.75rem', fontWeight: '700', marginBottom: '12px' }}>AI Savings Challenge Engine</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                  Our analytics scanner checks your spending spikes and logs dynamically.
                  Click the button below to generate 3 tailored financial challenges to boost your discipline!
                </p>
                <button 
                  onClick={handleGenerateChallenges} 
                  className="btn-primary" 
                  disabled={isGeneratingChallenges}
                  style={{ gap: '10px' }}
                >
                  {isGeneratingChallenges ? (
                    <>
                      <RefreshCw size={18} className="spinner" />
                      <span>Scanning Accounts...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span>Generate Tailored Challenges</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {challenges.length === 0 ? (
              <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No active challenges. Generate some above to kickstart your savings!
              </div>
            ) : (
              <div className="challenges-grid">
                {challenges.map(c => (
                  <div key={c.id} className={`challenge-card glass-panel-interactive ${c.completed ? 'completed' : ''}`}>
                    <div className="challenge-badge-row">
                      <span className={`difficulty-badge ${c.difficulty.toLowerCase()}`}>
                        {c.difficulty}
                      </span>
                      <span className="challenge-xp">+{c.rewardXp} XP</span>
                    </div>

                    <h3 className="challenge-title">{c.title}</h3>
                    <p className="challenge-desc">{c.description}</p>
                    
                    <div className="challenge-progress-section">
                      <div className="challenge-progress-text">
                        <span>Target Days</span>
                        <span>{c.currentProgress} / {c.targetDays}</span>
                      </div>
                      <div className="category-progress-bar-bg">
                        <div 
                          className="category-progress-bar-fill" 
                          style={{ 
                            width: `${(c.currentProgress / c.targetDays) * 100}%`,
                            background: 'linear-gradient(90deg, var(--primary), var(--secondary))'
                          }}
                        ></div>
                      </div>
                    </div>

                    {c.completed ? (
                      <div className="challenge-completed-banner">
                        <CheckCircle size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
                        Completed & Claimed!
                      </div>
                    ) : (
                      <button onClick={() => handleCompleteChallenge(c.id)} className="btn-secondary" style={{ width: '100%', gap: '6px' }}>
                        <span>Verify Progress</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. HEATMAP PAGE */}
        {activeTab === 'heatmap' && (
          <div className="glass-panel heatmap-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '8px' }}>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <div>{heatmapMonth.toLocaleString('default', { month: 'long', year: 'numeric' })} Spending Calendar</div>
                <div>
                  <button className="btn-secondary" onClick={() => changeHeatmapMonth(-1)} style={{ marginRight: '8px' }}>&lt;</button>
                  <button className="btn-secondary" onClick={() => changeHeatmapMonth(1)}>&gt;</button>
                </div>
              </div>
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Hover over the boxes to see your exact logged expenses on those dates.
            </p>

            <div className="heatmap-grid-container">
              <div className="heatmap-grid">
                {renderHeatmapGrid()}
              </div>

              <div className="heatmap-legend">
                <div className="legend-item">
                  <div className="legend-box empty"></div>
                  <span>$0 spent</span>
                </div>
                <div className="legend-item">
                  <div className="legend-box green"></div>
                  <span>Under $40</span>
                </div>
                <div className="legend-item">
                  <div className="legend-box yellow"></div>
                  <span>$40 - $100</span>
                </div>
                <div className="legend-item">
                  <div className="legend-box red"></div>
                  <span>Over $100</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. GOALS PAGE */}
        {activeTab === 'goals' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
              <button onClick={() => setIsGoalModalOpen(true)} className="btn-primary">
                <PlusCircle size={18} /> Create Savings Target
              </button>
            </div>

            {goals.length === 0 ? (
              <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No active savings goals. Create a new goal like "Gaming Setup" or "Vacation" to get started!
              </div>
            ) : (
              <div className="goals-grid">
                {goals.map(g => {
                  const pct = Math.min(100, Math.round(((g.currentAmount || 0) / g.targetAmount) * 100));
                  return (
                    <div key={g.id} className="goal-card glass-panel">
                      <div className="goal-header">
                        <div>
                          <h3 className="goal-title">{g.name}</h3>
                          <span className="goal-date">Target: {new Date(g.deadline).toLocaleDateString()}</span>
                        </div>
                        <button onClick={() => handleDeleteGoal(g.id)} className="action-btn" style={{ padding: '6px' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="goal-amount-row">
                        <span className="goal-amount-current">${g.currentAmount.toFixed(2)}</span>
                        <span className="goal-amount-target">goal of ${g.targetAmount.toFixed(2)}</span>
                      </div>

                      <div className="challenge-progress-section">
                        <div className="challenge-progress-text">
                          <span>Target Met</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="category-progress-bar-bg">
                          <div 
                            className="category-progress-bar-fill" 
                            style={{ 
                              width: `${pct}%`,
                              background: pct >= 100 ? 'var(--success)' : 'linear-gradient(90deg, var(--secondary), var(--primary))'
                            }}
                          ></div>
                        </div>
                      </div>

                      <button 
                        onClick={() => { setSelectedGoalId(g.id); setIsDepositModalOpen(true); }}
                        className="btn-primary" 
                        style={{ width: '100%', padding: '10px 16px', fontSize: '0.9rem' }}
                      >
                        <Plus size={16} /> Deposit Funds
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 6. AI MONTHLY REPORT PAGE */}
        {activeTab === 'report' && (
          <div className="glass-panel report-view">
            {isGeneratingReport ? (
              <div className="loader-container">
                <RefreshCw size={40} className="spinner" style={{ color: 'var(--primary)' }} />
                <span>Running AI data analytics compiler...</span>
              </div>
            ) : report ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px', gap: '12px' }}>
                  <button onClick={fetchMonthlyReport} className="btn-secondary" style={{ gap: '8px' }}>
                    <RefreshCw size={16} /> Regenerate
                  </button>
                  <button onClick={downloadReportText} className="btn-primary" style={{ gap: '8px' }}>
                    <Download size={16} /> Download PDF/Text
                  </button>
                </div>

                <div className="report-markdown">
                  {/* Clean custom rendering of our reports */}
                  {report.adviceText.split('\n').map((line, idx) => {
                    if (line.startsWith('###')) {
                      return <h3 key={idx} style={{ marginTop: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '6px' }}>{line.replace('###', '').trim()}</h3>;
                    }
                    if (line.startsWith('-') || line.startsWith('*')) {
                      const cleanLine = line.substring(1).trim();
                      return <li key={idx} style={{ marginLeft: '20px', marginBottom: '6px' }}>{cleanLine}</li>;
                    }
                    if (line.match(/^\d+\./)) {
                      return <li key={idx} style={{ marginLeft: '20px', listStyleType: 'decimal', marginBottom: '8px', fontWeight: '500' }}>{line.replace(/^\d+\./, '').trim()}</li>;
                    }
                    if (line.trim() === '') return <div key={idx} style={{ height: '10px' }}></div>;
                    return <p key={idx}>{line}</p>;
                  })}
                </div>
              </div>
            ) : (
              <div className="loader-container">
                <ShieldAlert size={40} style={{ color: 'var(--danger)' }} />
                <span>Could not generate financial report. Ensure transactions are loaded.</span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* TRANSACTION MODAL */}
      {isTxModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h2>Add Transaction Log</h2>
              <button className="modal-close" onClick={() => setIsTxModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleAddTransaction}>
              <div className="auth-form-group">
                <label>Transaction Title</label>
                <input 
                  type="text" 
                  className="glass-input" 
                  placeholder="Grocery at Whole Foods"
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  required
                />
              </div>

              <div className="modal-form-row">
                <div className="auth-form-group">
                  <label>Amount ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0.01"
                    className="glass-input" 
                    placeholder="45.99"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    required
                  />
                </div>
                
                <div className="auth-form-group">
                  <label>Type</label>
                  <select 
                    className="glass-input glass-select"
                    value={txType}
                    onChange={(e) => setTxType(e.target.value)}
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>

              <div className="modal-form-row">
                <div className="auth-form-group">
                  <label>Category</label>
                  <select 
                    className="glass-input glass-select"
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                  >
                    {txType === 'expense' ? (
                      <>
                        <option value="Food">Food</option>
                        <option value="Shopping">Shopping</option>
                        <option value="Travel">Travel</option>
                        <option value="Bills">Bills</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Education">Education</option>
                        <option value="Other">Other</option>
                      </>
                    ) : (
                      <>
                        <option value="Salary">Salary</option>
                        <option value="Investment">Investment</option>
                        <option value="Other">Other</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="auth-form-group">
                  <label>Date</label>
                  <input 
                    type="date" 
                    className="glass-input"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-form-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsTxModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add Log</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GOAL MODAL */}
      {isGoalModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h2>Create Savings Target</h2>
              <button className="modal-close" onClick={() => setIsGoalModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleAddGoal}>
              <div className="auth-form-group">
                <label>Goal Target Name</label>
                <input 
                  type="text" 
                  className="glass-input" 
                  placeholder="New laptop purchase"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  required
                />
              </div>

              <div className="modal-form-row">
                <div className="auth-form-group">
                  <label>Target Amount ($)</label>
                  <input 
                    type="number" 
                    min="1"
                    className="glass-input" 
                    placeholder="1200"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    required
                  />
                </div>

                <div className="auth-form-group">
                  <label>Initial Deposit ($)</label>
                  <input 
                    type="number" 
                    min="0"
                    className="glass-input" 
                    placeholder="100"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-form-row">
                <div className="auth-form-group">
                  <label>Category</label>
                  <select 
                    className="glass-input glass-select"
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                  >
                    <option value="Entertainment">Entertainment</option>
                    <option value="Shopping">Shopping</option>
                    <option value="Housing">Housing</option>
                    <option value="Education">Education</option>
                    <option value="Travel">Travel</option>
                    <option value="Investment">Investment</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="auth-form-group">
                  <label>Target Deadline</label>
                  <input 
                    type="date" 
                    className="glass-input"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-form-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsGoalModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Target</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEPOSIT MODAL */}
      {isDepositModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h2>Deposit Funds</h2>
              <button className="modal-close" onClick={() => { setIsDepositModalOpen(false); setSelectedGoalId(null); }}>&times;</button>
            </div>

            <form onSubmit={handleDepositGoal}>
              <div className="auth-form-group">
                <label>Deposit Amount ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  min="0.01"
                  className="glass-input" 
                  placeholder="50.00"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="modal-form-actions">
                <button type="button" className="btn-secondary" onClick={() => { setIsDepositModalOpen(false); setSelectedGoalId(null); }}>Cancel</button>
                <button type="submit" className="btn-primary">Deposit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
