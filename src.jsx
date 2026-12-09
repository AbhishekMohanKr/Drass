import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Layers3,
  Zap,
  ChartNoAxesCombined,
  Bell,
  Wallet,
  Plus,
  Minus,
  Menu,
  X,
  TrendingUp,
  Check,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import './style.css';
import ExchangePage from './ExchangePage.jsx';
import { ReviewerProvider, ReviewerModeToggle } from './ReviewerContext.jsx';

const FAQ_ITEMS = [
  {
    q: 'What is Stock Lending and Borrowing (SLBM)?',
    a: 'The Stock Lending and Borrowing Mechanism (SLBM) is an exchange-regulated framework that lets you lend eligible shares you already own for a rental fee, or borrow shares for trading strategies. Every contract specifies a rental fee and an expiry date.',
  },
  {
    q: 'What are the charges for renting stocks on Drass?',
    a: 'Renting stocks on Drass carries zero brokerage. Standard Depository Participant (DP) charges, exchange transaction fees, and applicable statutory taxes still apply.',
  },
  {
    q: 'Which stocks can I rent or borrow?',
    a: 'Only exchange-approved securities under the SLBM segment are eligible. You can view the full approved securities list and check which of your holdings qualify inside the Drass SLBM screener.',
  },
  {
    q: 'What happens to dividends and corporate actions while shares are lent?',
    a: 'You continue to remain the beneficial owner of economic corporate benefits. Dividends, bonuses, and other corporate actions declared during the lending tenure are passed through to the lender as per exchange SLBM rules.',
  },
  {
    q: 'Can I recall my shares back before expiry?',
    a: 'Yes, you can place an early recall request at any time. However, early return depends on the contract terms and the availability of a replacement lender in the market.',
  },
  {
    q: 'What happens when the contract expires?',
    a: 'Shares are automatically returned through the clearing corporation upon contract expiry and typically reflect in your demat account within 24–48 hours.',
  },
];

const STRATEGY_CONTENT = {
  lend: {
    badge: 'FOR LENDERS',
    panelTitle: 'Three steps to\nstart lending.',
    cta: 'Start lending',
    items: [
      {
        title: 'Earn extra income',
        text: 'Put idle holdings to work and earn rental income over and above your long-term portfolio returns.',
      },
      {
        title: 'Exchange-backed settlement',
        text: 'All SLBM contracts settle through the clearing corporation with built-in counterparty safeguards.',
      },
      {
        title: 'Stay invested long term',
        text: 'Keep participating in stock price appreciation and corporate benefits while your shares are on rent.',
      },
    ],
    steps: [
      {
        title: 'Explore eligible stocks',
        text: 'Browse exchange-approved securities in the SLBM “Live Now” screener on Drass.',
      },
      {
        title: 'Set your terms',
        text: 'Choose the share quantity, rental fee per share, and contract expiry tenure.',
      },
      {
        title: 'Submit your lending order',
        text: 'Review the estimated yield and click Rent Now to place your order on the exchange.',
      },
    ],
  },
  borrow: {
    badge: 'FOR BORROWERS',
    panelTitle: 'Three steps to\nborrow shares.',
    cta: 'Start borrowing',
    items: [
      {
        title: 'Hold short positions longer',
        text: 'Borrow eligible securities beyond intraday limits when your trading thesis calls for a multi-day short.',
      },
      {
        title: 'Meet delivery obligations',
        text: 'Cover short delivery requirements on time and avoid potential exchange auction penalties.',
      },
      {
        title: 'Capture arbitrage spreads',
        text: 'Execute cash-and-futures arbitrage strategies seamlessly using transparent SLBM borrowing rates.',
      },
    ],
    steps: [
      {
        title: 'Check borrowing availability',
        text: 'View live lending supply and prevailing market rental rates in the SLBM screener.',
      },
      {
        title: 'Choose quantity & tenure',
        text: 'Select the shares you need, the contract series, and post required exchange collateral.',
      },
      {
        title: 'Confirm borrow order',
        text: 'Place your borrow order and return the shares automatically on or before expiry.',
      },
    ],
  },
};

const BENEFITS = [
  {
    icon: Wallet,
    tag: 'Yield',
    title: 'Extra income',
    text: 'Earn rental fees from exchange-approved stocks already sitting in your demat account.',
  },
  {
    icon: Zap,
    tag: 'Seamless',
    title: 'Fast activation',
    text: 'Enable SLBM on Drass in minutes and discover active lending demand immediately.',
  },
  {
    icon: ChartNoAxesCombined,
    tag: 'Discovery',
    title: 'Rental insights',
    text: 'Compare live yields, tenure series, and demand with a dedicated SLBM screener.',
  },
  {
    icon: Bell,
    tag: 'Control',
    title: 'Stay in the loop',
    text: 'Track active contracts, recall windows, and payout schedules with real-time alerts.',
  },
];

const CALC_PRESETS = [
  { label: 'Conservative (~3% p.a.)', qty: 100, price: 1000, days: 30, rent: 2.5 },
  { label: 'Balanced (~6% p.a.)', qty: 100, price: 1000, days: 30, rent: 5 },
  { label: 'High demand (~12% p.a.)', qty: 100, price: 1000, days: 30, rent: 10 },
];

function DrassLogo({ uid = 'hdr', size = 32 }) {
  return (
    <svg
      className="drass-svg-mark"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`drass-tile-${uid}`} x1="3" y1="3" x2="33" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#19244A" />
          <stop offset="100%" stopColor="#090D1C" />
        </linearGradient>
        <linearGradient id={`drass-west-${uid}`} x1="7.5" y1="24.5" x2="20" y2="12.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6C86FF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#C5D1FF" />
        </linearGradient>
        <linearGradient id={`drass-east-${uid}`} x1="15" y1="24.5" x2="28.5" y2="11.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6C86FF" />
          <stop offset="55%" stopColor="#9CB0FF" />
          <stop offset="100%" stopColor="#5EEAD4" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="9"
        fill={`url(#drass-tile-${uid})`}
        stroke="#9CB0FF"
        strokeOpacity="0.34"
        strokeWidth="1.2"
      />
      <path
        d="M7.5 24L14 13.5L18.5 20.5"
        stroke={`url(#drass-west-${uid})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 24L21.5 12L28.5 24"
        stroke="#101833"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 24L21.5 12L28.5 24"
        stroke={`url(#drass-east-${uid})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21.5" cy="12" r="2" fill="#5EEAD4" />
    </svg>
  );
}

function sanitizePositive(value) {
  if (value === '') return '';
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) return '0';
  return value;
}

function App() {
  const [tab, setTab] = useState('lend');
  const [openFaq, setOpenFaq] = useState(0);
  const [qty, setQty] = useState('100');
  const [rent, setRent] = useState('5');
  const [price, setPrice] = useState('1000');
  const [days, setDays] = useState('30');
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('drass_theme') || 'dark');
  const [userEmail, setUserEmail] = useState(() => sessionStorage.getItem('drass_user_email') || '');
  const [page, setPage] = useState(() =>
    window.location.hash === '#exchange' && sessionStorage.getItem('drass_user_email')
      ? 'exchange'
      : 'landing'
  );
  const [modalMode, setModalMode] = useState(null); // 'login' | 'open' | 'account' | 'terms' | 'support' | null
  const [formEmail, setFormEmail] = useState('');

  const numQty = Math.max(0, Number(qty) || 0);
  const numRent = Math.max(0, Number(rent) || 0);
  const numPrice = Math.max(0, Number(price) || 0);
  const numDays = Math.max(0, Number(days) || 0);

  const portfolioValue = numQty * numPrice;
  const amount = numQty * numRent;
  const periodReturn = numPrice > 0 ? (numRent / numPrice) * 100 : 0;
  const annualReturn = numPrice > 0 && numDays > 0 ? (numRent / numPrice) * (365 / numDays) * 100 : 0;

  const activeStrategy = STRATEGY_CONTENT[tab];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('drass_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalMode(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#exchange') {
        if (userEmail) {
          setPage('exchange');
        } else {
          window.location.hash = 'top';
          setPage('landing');
          setModalMode('login');
        }
      } else {
        setPage('landing');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [userEmail]);

  const goToExchange = () => {
    window.location.hash = 'exchange';
    setPage('exchange');
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const goToLanding = () => {
    window.location.hash = 'top';
    setPage('landing');
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const openModal = (mode) => {
    setModalMode(mode);
    setMenuOpen(false);
  };

  const startFlow = (mode = 'open') => {
    if (userEmail) {
      goToExchange();
    } else {
      openModal(mode);
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem('drass_user_email');
    setUserEmail('');
    setFormEmail('');
    setModalMode(null);
    goToLanding();
  };

  const applyPreset = (preset) => {
    setQty(String(preset.qty));
    setPrice(String(preset.price));
    setDays(String(preset.days));
    setRent(String(preset.rent));
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    const cleaned = formEmail.trim();
    if (!cleaned) return;
    sessionStorage.setItem('drass_user_email', cleaned);
    setUserEmail(cleaned);
    setModalMode(null);
    goToExchange();
  };

  return (
    <>
      {page === 'exchange' ? (
        <>
          <ReviewerModeToggle />
          <ExchangePage
            logo={<DrassLogo uid="ex" size={30} />}
            userEmail={userEmail}
            theme={theme}
            onToggleTheme={toggleTheme}
            onBackToLanding={goToLanding}
            onOpenAccountModal={openModal}
          />
        </>
      ) : (
        <>
          <header>
            <div className="wrap nav">
              <div className="brand-lockup">
                <a className="logo" href="#top" aria-label="Drass by Nubra home">
                  <DrassLogo uid="hdr" />
                  <span>drass<i>.</i></span>
                </a>
                <span className="brand-nubra">by nubra</span>
              </div>
              <nav className={menuOpen ? 'show' : ''} aria-label="Primary navigation">
                <a href="#benefits" onClick={() => setMenuOpen(false)}>Benefits</a>
                <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
                <a href="#calculator" onClick={() => setMenuOpen(false)}>Calculator</a>
                <a href="#faq" onClick={() => setMenuOpen(false)}>FAQs</a>
                <button
                  type="button"
                  className="mobile-login"
                  onClick={() => startFlow('login')}
                >
                  {userEmail ? 'Open Exchange' : 'Log in'}
                </button>
              </nav>
          <div className="actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button type="button" className="login" onClick={() => startFlow('login')}>
              {userEmail ? 'Exchange' : 'Log in'}
            </button>
            <button type="button" className="nav-btn" onClick={() => startFlow('open')}>
              {userEmail ? 'Go to Terminal' : 'Open account'} <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="menu"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero-shell">
          <div className="hero-grid-bg" aria-hidden="true" />
          <div className="wrap hero">
            <div className="hero-copy">
              <div className="eyebrow">
                <span /> STOCK LENDING &amp; BORROWING (SLBM)
              </div>
              <h1>
                Your stocks can do <em>more.</em>
              </h1>
              <p className="hero-sub">
                Rent your holdings.
                <br />
                <strong>Make your portfolio work harder.</strong>
              </p>
              <p className="desc">
                Earn additional rental income on the shares you already own through exchange-regulated
                Stock Lending and Borrowing on Drass.
              </p>
              <div className="yield-callout">
                <span className="yield-callout-icon">
                  <TrendingUp size={16} />
                </span>
                <div className="yield-callout-text">
                  <strong>
                    Earn <em>up to 35% p.a.</em>
                  </strong>{' '}
                  over &amp; above your portfolio returns.*
                </div>
              </div>
              <div className="hero-actions">
                <button type="button" className="primary" onClick={() => startFlow('open')}>
                  Start renting <ArrowUpRight size={18} />
                </button>
                <a className="text-link" href="#how">
                  See how it works <ArrowRight size={17} />
                </a>
              </div>
              <div className="hero-note">
                <ShieldCheck size={17} />
                <span>Exchange-backed settlement</span>
                <span className="dot-sep">•</span>
                <span>Zero brokerage on renting</span>
                <span className="dot-sep">•</span>
                <span>*Rates vary by stock demand</span>
              </div>
            </div>

            <div className="visual">
              <div className="glow" aria-hidden="true" />
              <div className="glow glow-secondary" aria-hidden="true" />

              <div className="visual-top">
                <span>YOUR PORTFOLIO, WORKING HARDER</span>
                <span className="preview-pill">ILLUSTRATIVE PREVIEW</span>
              </div>

              <div className="portfolio">
                <div className="card-heading">
                  <div>
                    <span className="label">STOCK LENDING (SLBM)</span>
                    <h3>Rent your holdings</h3>
                  </div>
                  <div className="icon icon-glow">
                    <Layers3 size={21} />
                  </div>
                </div>

                <div className="stock">
                  <div className="stock-icon">
                    <TrendingUp size={18} />
                  </div>
                  <div className="stock-meta">
                    <b>Your portfolio</b>
                    <small>Exchange-approved stocks</small>
                  </div>
                  <span className="status">
                    <span className="status-dot" />
                    Ready to rent
                  </span>
                </div>

                <div className="line" />

                <div className="income-head">
                  <div>
                    <div className="income-label">Estimated cumulative rental income</div>
                    <div className="income">Extra income</div>
                  </div>
                  <span className="yield-badge">~4.8% p.a. est.</span>
                </div>

                <div className="chart">
                  <svg viewBox="0 0 400 110" preserveAspectRatio="none" role="img" aria-label="Illustrative rental income growth curve">
                    <defs>
                      <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6c8cff" stopOpacity="0.38" />
                        <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="lineStroke" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7c96ff" />
                        <stop offset="60%" stopColor="#a7bcff" />
                        <stop offset="100%" stopColor="#5eead4" />
                      </linearGradient>
                      <filter id="lineGlow" x="-10%" y="-20%" width="120%" height="140%">
                        <feGaussianBlur stdDeviation="3.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <line x1="0" y1="26" x2="400" y2="26" stroke="rgba(148,163,184,0.12)" strokeDasharray="4 4" />
                    <line x1="0" y1="58" x2="400" y2="58" stroke="rgba(148,163,184,0.12)" strokeDasharray="4 4" />
                    <line x1="0" y1="90" x2="400" y2="90" stroke="rgba(148,163,184,0.12)" strokeDasharray="4 4" />
                    <path
                      d="M0 92 C35 88 45 74 78 78 S122 65 156 68 S198 46 228 52 S268 29 296 35 S350 14 394 10 L394 110 L0 110Z"
                      fill="url(#areaFill)"
                    />
                    <path
                      d="M0 92 C35 88 45 74 78 78 S122 65 156 68 S198 46 228 52 S268 29 296 35 S350 14 394 10"
                      fill="none"
                      stroke="url(#lineStroke)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      filter="url(#lineGlow)"
                    />
                    <circle cx="394" cy="10" r="7" fill="rgba(94, 234, 212, 0.25)" />
                    <circle cx="394" cy="10" r="3.5" fill="#5eead4" />
                  </svg>
                  <div className="chart-axis">
                    <span>M1</span>
                    <span>M3</span>
                    <span>M6</span>
                    <span>M9</span>
                    <span>12M</span>
                  </div>
                </div>

                <div className="card-bottom">
                  <span>SHARES STAY IN YOUR DEMAT</span>
                  <span>CLEARING CORP SETTLED</span>
                </div>
              </div>

              <div className="visual-footer">
                <div className="visual-caption">
                  <span>A SMARTER WAY TO HOLD</span>
                  <Sparkles size={13} className="caption-spark" />
                </div>
                <div className="floating">
                  <span className="floating-check">
                    <Check size={15} strokeWidth={2.8} />
                  </span>
                  <div>
                    <b>Put your holdings to work</b>
                    <small>Simple. Transparent. On Drass.</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="strip">
          <div className="wrap strip-inner">
            <div>
              <strong>More from your portfolio.</strong>
              <span> Without changing your long-term investment view.</span>
            </div>
            <a href="#calculator">
              Estimate your rental income <ArrowRight size={16} />
            </a>
          </div>
        </section>

        <section className="section wrap" id="benefits">
          <div className="section-head">
            <div>
              <div className="eyebrow">
                <span /> THE DRASS ADVANTAGE
              </div>
              <h2>
                Holding stocks? <em>Make them count.</em>
              </h2>
            </div>
            <p>Everything you need to evaluate, lend, and monitor your holdings in one place.</p>
          </div>
          <div className="benefits">
            {BENEFITS.map(({ icon: Icon, tag, title, text }) => (
              <article className="benefit" key={title}>
                <div className="benefit-top">
                  <div className="icon">
                    <Icon size={20} />
                  </div>
                  <span className="benefit-tag">{tag}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section split wrap" id="how">
          <div>
            <div className="eyebrow">
              <span /> MADE FOR YOUR STRATEGY
            </div>
            <h2>
              A little more flexibility.
              <br />
              <em>A lot more possibility.</em>
            </h2>
            <p className="desc">
              Whether you want steady rental income from long-term holdings or need to borrow shares for a
              trading strategy, SLBM adapts to your goal.
            </p>
            <div className="tabs" role="tablist" aria-label="SLBM Strategy">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'lend'}
                className={tab === 'lend' ? 'active' : ''}
                onClick={() => setTab('lend')}
              >
                For lenders
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'borrow'}
                className={tab === 'borrow' ? 'active' : ''}
                onClick={() => setTab('borrow')}
              >
                For borrowers
              </button>
            </div>
            {activeStrategy.items.map((item, i) => (
              <div className="list-item" key={item.title}>
                <span className="item-index">0{i + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="steps">
            <div className="panel-label">
              <span>{activeStrategy.badge} • HOW IT WORKS</span>
              <span>01 — 03</span>
            </div>
            <h3>
              {activeStrategy.panelTitle.split('\n')[0]}
              <br />
              <em>{activeStrategy.panelTitle.split('\n')[1]}</em>
            </h3>
            <div className="steps-list">
              {activeStrategy.steps.map((step, i) => (
                <div className="step" key={step.title}>
                  <span>0{i + 1}</span>
                  <div>
                    <b>{step.title}</b>
                    <p>{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="panel-link" onClick={() => startFlow('open')}>
              <span>{activeStrategy.cta}</span>
              <ArrowUpRight size={17} />
            </button>
          </div>
        </section>

        <section className="calculator" id="calculator">
          <div className="wrap calc-layout">
            <div>
              <div className="eyebrow">
                <span /> PLAN AHEAD
              </div>
              <h2>
                See what your
                <br />
                <em>stocks could earn.</em>
              </h2>
              <p className="desc">
                Explore an illustrative gross rental estimate. Actual rental rates, demand, and statutory
                charges vary by stock and expiry series.
              </p>

              <div className="preset-row" aria-label="Example rental scenarios">
                {CALC_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.label}
                    className="preset-chip"
                    onClick={() => applyPreset(preset)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="inputs">
                <label>
                  Quantity to rent (shares)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={qty}
                    onChange={(e) => setQty(sanitizePositive(e.target.value))}
                  />
                </label>
                <label>
                  Total rent per share for period (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={rent}
                    onChange={(e) => setRent(sanitizePositive(e.target.value))}
                  />
                </label>
                <label>
                  Current share price (₹)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={price}
                    onChange={(e) => setPrice(sanitizePositive(e.target.value))}
                  />
                </label>
                <label>
                  Rental period (days)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={days}
                    onChange={(e) => setDays(sanitizePositive(e.target.value))}
                  />
                </label>
              </div>
            </div>

            <div className="result">
              <div className="result-top">
                <span>YOUR ESTIMATE</span>
                <span className="result-pill">ILLUSTRATIVE</span>
              </div>
              <p>Estimated gross rental income</p>
              <div className="amount">
                ₹{amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
              <div className="line" />
              <div className="result-row">
                <span>Portfolio value lent</span>
                <b>₹{portfolioValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b>
              </div>
              <div className="result-row">
                <span>Quantity &amp; tenure</span>
                <b>
                  {numQty.toLocaleString('en-IN')} shares · {numDays} days
                </b>
              </div>
              <div className="result-row">
                <span>Gross return for period</span>
                <b>{periodReturn.toFixed(2)}%</b>
              </div>
              <div className="result-row">
                <span>Annualised gross yield</span>
                <b className="yield-highlight">{annualReturn.toFixed(2)}% p.a.</b>
              </div>
              <small>
                Illustration only (Quantity × Rent per share for period). Excludes DP charges, exchange
                fees, and applicable taxes; not a guaranteed return.
              </small>
            </div>
          </div>
        </section>

        <section className="section wrap faq-section" id="faq">
          <div>
            <div className="eyebrow">
              <span /> GOOD TO KNOW
            </div>
            <h2>
              Questions?
              <br />
              <em>We&apos;ve got answers.</em>
            </h2>
            <p className="desc">
              The essentials of Stock Lending and Borrowing on Drass, explained clearly.
            </p>
            <a className="text-link" href="#calculator">
              Try the rental calculator <ArrowRight size={17} />
            </a>
          </div>
          <div className="faq-list">
            {FAQ_ITEMS.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div className={`faq ${isOpen ? 'open' : ''}`} key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                  </button>
                  {isOpen && <p>{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        <section className="cta wrap">
          <div>
            <div className="eyebrow">
              <span /> READY WHEN YOU ARE
            </div>
            <h2>
              Let your stocks do <em>more.</em>
            </h2>
            <p>Unlock an extra stream of income without selling your long-term holdings.</p>
          </div>
          <button type="button" className="primary" onClick={() => startFlow('open')}>
            Open a Drass account <ArrowUpRight size={18} />
          </button>
        </section>
      </main>

      <footer>
        <div className="wrap footer">
          <div className="brand-lockup">
            <a className="logo" href="#top" aria-label="Drass home">
              <DrassLogo uid="ftr" />
              <span>drass<i>.</i></span>
            </a>
            <span className="brand-nubra">by nubra</span>
          </div>
          <span>A Zanskar Securities platform · Built for active investors.</span>
          <div className="footer-links">
            <a href="#benefits">Benefits</a>
            <a href="#how">How it works</a>
            <a href="#calculator">Calculator</a>
            <button type="button" onClick={() => openModal('support')}>
              Support
            </button>
            <button type="button" onClick={() => openModal('terms')}>
              Terms
            </button>
          </div>
        </div>
        <div className="wrap disclaimer">
          Drass is the Stock Lending and Borrowing Mechanism (SLBM) product of Nubra, operated by
          Zanskar Securities Private Limited. Investments in securities markets are subject to market
          risks. Read all related documents carefully before investing. SLBM transactions are subject
          to exchange rules, scrip eligibility, clearing corporation settlement, DP charges, and
          applicable taxes.
        </div>
      </footer>
        </>
      )}

      {modalMode && (
        <div className="modal-backdrop" onClick={() => setModalMode(null)} role="presentation">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setModalMode(null)}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            {(modalMode === 'open' || modalMode === 'login') && (
              <>
                <div className="eyebrow">
                  <span /> {modalMode === 'open' ? 'GET STARTED WITH DRASS' : 'DRASS CLIENT ACCESS'}
                </div>
                <h3 id="modal-title">
                  {modalMode === 'open' ? 'Open your Drass SLBM account' : 'Log in to Drass'}
                </h3>
                <form className="modal-form" onSubmit={handleModalSubmit}>
                  <p className="modal-desc">
                    {modalMode === 'open'
                      ? 'Enter your email to open your Drass SLBM account and launch the Exchange terminal.'
                      : 'Enter your email to sign in and open the Drass SLBM Exchange.'}
                  </p>
                  <label>
                    Email address
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                    />
                  </label>
                  <button type="submit" className="primary modal-submit">
                    {modalMode === 'open' ? 'Continue to Exchange' : 'Log in & Open Exchange'}
                    <ArrowRight size={16} />
                  </button>
                </form>
              </>
            )}

            {modalMode === 'account' && (
              <>
                <div className="eyebrow">
                  <span /> DRASS SESSION
                </div>
                <h3 id="modal-title">Signed in to Drass</h3>
                <p className="modal-desc">
                  Active SLBM session for <b>{userEmail}</b> on Zanskar Securities × Nubra.
                </p>
                <div className="modal-account-actions">
                  <button type="button" className="primary" onClick={() => setModalMode(null)}>
                    Back to Exchange
                  </button>
                  <button type="button" className="ex-act-btn neg-act" onClick={handleSignOut}>
                    Sign out
                  </button>
                </div>
              </>
            )}

            {modalMode === 'support' && (
              <>
                <div className="eyebrow">
                  <span /> DRASS SUPPORT
                </div>
                <h3 id="modal-title">Need help with SLBM?</h3>
                <p className="modal-desc">
                  Our SLBM desk assists with eligible stock checks, lending order status, early recall
                  requests, and settlement timelines during market hours (9:00 AM – 6:00 PM IST, Mon–Fri).
                </p>
                <div className="modal-info-box">
                  <div>
                    <span>Email desk</span>
                    <b>support@drass.in</b>
                  </div>
                  <div>
                    <span>Settlement window</span>
                    <b>24–48 hrs post expiry</b>
                  </div>
                </div>
              </>
            )}

            {modalMode === 'terms' && (
              <>
                <div className="eyebrow">
                  <span /> DISCLOSURES &amp; TERMS
                </div>
                <h3 id="modal-title">SLBM Terms &amp; Risk Disclosures</h3>
                <p className="modal-desc">
                  All Stock Lending and Borrowing transactions on Drass (by Nubra) are executed through
                  Zanskar Securities Private Limited across recognized stock exchanges and settled by
                  their clearing corporations. Zero brokerage applies to stock lending orders; Depository
                  Participant (DP) charges, exchange fees, and statutory taxes apply separately. Early
                  recall of lent shares is subject to market liquidity and replacement lender
                  availability.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <ReviewerProvider>
    <App />
  </ReviewerProvider>
);
