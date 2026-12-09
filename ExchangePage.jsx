import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search,
  ArrowLeft,
  X,
  Check,
  Sparkles,
  ChevronRight,
  Layers3,
  Info,
  Lock,
  Plus,
  SlidersHorizontal,
  Eye,
  EyeOff,
  RefreshCw,
  ChevronsRight,
  Briefcase,
  ArrowUpRight,
  Sun,
  Moon,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  WATCHLISTS,
  LIVE_DEMAND_ROWS,
  MARKET_WATCH_ROWS,
  BORROW_PICKS_ROWS,
  ELIGIBLE_HOLDINGS,
  INITIAL_PORTFOLIO,
  INITIAL_ORDERS,
  EOD_UNMATCHED_ORDERS,
  PAST_ORDERS,
} from './exchangeData.js';
import { useReviewer, ReviewerModeToggle } from './ReviewerContext.jsx';

function formatInr(n, decimals = 2) {
  return Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function SpreadCell({ spread }) {
  const cls = spread.val > 0 ? 'pos' : spread.val < 0 ? 'neg' : 'flat';
  return (
    <span className={`spread-cell ${cls}`}>
      {spread.val.toFixed(2)} ({spread.pct.toFixed(2)}%)
    </span>
  );
}

function buildMarketDepth(item) {
  const basePrice =
    item.rentPerShare ?? item.lastOffer ?? item.bestBid ?? item.suggestedRent ?? 1.0;
  const totalQty = item.qtyDemand ?? item.rentedQty ?? item.qtyHeld ?? 600;
  const step = Math.max(0.05, Number((basePrice * 0.025).toFixed(2)));
  const weights = [0.28, 0.24, 0.2, 0.16, 0.12];

  const rows = weights.map((w, idx) => {
    const bidQty = Math.max(10, Math.round((totalQty * w) / 10) * 10);
    const askQty = Math.max(10, Math.round((totalQty * (w + 0.02)) / 10) * 10);
    return {
      bidOrders: Math.max(1, 5 - idx),
      bidQty,
      bidPrice: Math.max(0.05, basePrice - idx * step),
      askPrice: basePrice + (idx + 1) * step,
      askQty,
      askOrders: idx + 1,
    };
  });

  const totalBid = rows.reduce((s, r) => s + r.bidQty, 0);
  const totalAsk = rows.reduce((s, r) => s + r.askQty, 0);

  return {
    rows,
    totalBid,
    totalAsk,
    open: Math.max(0.05, basePrice - step),
    high: basePrice + step * 2,
    low: Math.max(0.05, basePrice - step * 2),
    prevClose: basePrice,
  };
}

export default function ExchangePage({
  logo,
  userEmail,
  theme,
  onToggleTheme,
  onBackToLanding,
  onOpenAccountModal,
}) {
  const { activeScenario, scenarioTrigger } = useReviewer();
  const [activeTab, setActiveTab] = useState('live'); // 'live' | 'market' | 'offer' | 'borrow' | 'portfolio' | 'orders' | 'past'
  const [watchlistKey, setWatchlistKey] = useState('Nifty 50');
  const [watchlistSearch, setWatchlistSearch] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [slbmActivated, setSlbmActivated] = useState(false);
  const [showEmptyOffer, setShowEmptyOffer] = useState(false);
  const [portfolioSubTab, setPortfolioSubTab] = useState('on_rent'); // 'on_rent' | 'borrowed' | 'pnl' | 'earnings'
  const [hidePortfolioValues, setHidePortfolioValues] = useState(false);
  const [showEmptyPortfolio, setShowEmptyPortfolio] = useState(false);

  const [portfolio, setPortfolio] = useState(INITIAL_PORTFOLIO);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [orderTicket, setOrderTicket] = useState(null); // { mode: 'RENT'|'OFFER'|'BORROW', item }
  const [ticketQty, setTicketQty] = useState('1');
  const [ticketRent, setTicketRent] = useState('0.50');
  const [ticketIsMarket, setTicketIsMarket] = useState(true);
  const [ticketTenure, setTicketTenure] = useState('series'); // 'series' | 'month' | 'long'
  const [ticketEstimatorOpen, setTicketEstimatorOpen] = useState(false);
  const [ticketError, setTicketError] = useState('');
  const [qtyClampNotice, setQtyClampNotice] = useState('');
  const [unpledgeSheetOpen, setUnpledgeSheetOpen] = useState(false);
  const [staleQuotePrompt, setStaleQuotePrompt] = useState(null);
  const [availableFunds, setAvailableFunds] = useState(10000);
  const [toastMsg, setToastMsg] = useState('');

  const [liveQuotes, setLiveQuotes] = useState({});
  const [spotFeedStatus, setSpotFeedStatus] = useState({ state: 'idle', label: 'Connecting...', updatedAt: '' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);

  const allQuoteSymbols = useMemo(() => {
    const syms = new Set(['^NSEI']);
    Object.values(WATCHLISTS).forEach((list) => list.forEach((item) => syms.add(item.symbol)));
    LIVE_DEMAND_ROWS.forEach((r) => syms.add(r.symbol));
    MARKET_WATCH_ROWS.forEach((r) => syms.add(r.symbol));
    BORROW_PICKS_ROWS.forEach((r) => syms.add(r.symbol));
    ELIGIBLE_HOLDINGS.forEach((r) => syms.add(r.symbol));
    return Array.from(syms);
  }, []);

  const refreshFeeds = useCallback(
    async (showToast = false) => {
      setIsRefreshing(true);
      try {
        const quotesRes = await fetch(
          `/api/live-quotes?symbols=${encodeURIComponent(allQuoteSymbols.join(','))}`
        ).catch(() => null);

        if (quotesRes && quotesRes.ok) {
          const data = await quotesRes.json();
          if (data.ok && data.quotes) {
            setLiveQuotes(data.quotes);
            setSpotFeedStatus({
              state: 'live',
              label: `Live Spot (${Object.keys(data.quotes).length} tickers)`,
              updatedAt: data.updatedAt,
            });
          } else {
            setSpotFeedStatus({ state: 'fallback', label: 'Fallback Quotes', updatedAt: '' });
          }
        } else {
          setSpotFeedStatus({ state: 'fallback', label: 'Static Mode (no proxy)', updatedAt: '' });
        }

        if (showToast) notify('Market feeds refreshed.');
      } finally {
        setIsRefreshing(false);
      }
    },
    [allQuoteSymbols]
  );

  useEffect(() => {
    refreshFeeds(false);
    const timer = setInterval(() => refreshFeeds(false), 30000);
    return () => clearInterval(timer);
  }, [refreshFeeds]);

  useEffect(() => {
    if (scenarioTrigger === 0) return;
    setSelectedStock(null);
    setOrderTicket(null);
    setTicketError('');
    setQtyClampNotice('');
    setUnpledgeSheetOpen(false);
    setStaleQuotePrompt(null);
    setToastMsg('');
    setTableSearch('');
    setSelectedSymbol('');
    setShowEmptyOffer(false);
    setShowEmptyPortfolio(false);
    setAvailableFunds(10000);
    setPortfolio(INITIAL_PORTFOLIO);
    window.scrollTo(0, 0);

    const relianceBase = ELIGIBLE_HOLDINGS[0];

    if (activeScenario === 'happy') {
      setActiveTab('offer');
      setOrders(INITIAL_ORDERS);
    } else if (activeScenario === 'edge1') {
      const pledgedReliance = {
        ...relianceBase,
        qtyHeld: 200,
        pledgedQty: 150,
      };
      setActiveTab('offer');
      setOrders(INITIAL_ORDERS);
      setTicketQty('50');
      setTicketRent('18.50');
      setTicketIsMarket(true);
      setTicketTenure('series');
      setTicketEstimatorOpen(false);
      setOrderTicket({ mode: 'OFFER', item: pledgedReliance });
    } else if (activeScenario === 'edge2') {
      setActiveTab('offer');
      setOrders(INITIAL_ORDERS);
      setTicketQty('100');
      setTicketRent('24.00');
      setTicketIsMarket(false);
      setTicketTenure('series');
      setTicketEstimatorOpen(false);
      setOrderTicket({ mode: 'OFFER', item: relianceBase });
    } else if (activeScenario === 'edge3') {
      const kaynes = LIVE_DEMAND_ROWS.find((r) => r.symbol === 'KAYNES') || LIVE_DEMAND_ROWS[0];
      setActiveTab('live');
      setOrders(INITIAL_ORDERS);
      setTicketQty('40');
      setTicketRent(kaynes.rentPerShare.toFixed(2));
      setTicketIsMarket(true);
      setTicketTenure('series');
      setTicketEstimatorOpen(false);
      setOrderTicket({ mode: 'RENT', item: kaynes, stalePending: true });
    } else if (activeScenario === 'edge4') {
      setActiveTab('orders');
      setOrders(EOD_UNMATCHED_ORDERS);
    }
  }, [activeScenario, scenarioTrigger]);

  const niftyQuote = liveQuotes['^NSEI'] || { ltp: 25935.35, change: 14.15, pct: 0.05 };

  const watchlistItems = useMemo(() => {
    const base = (WATCHLISTS[watchlistKey] || []).map((item) => {
      const q = liveQuotes[item.symbol];
      return q ? { ...item, ltp: q.ltp, change: q.change, pct: q.pct } : item;
    });
    const q = watchlistSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((s) => s.symbol.toLowerCase().includes(q));
  }, [watchlistKey, watchlistSearch, liveQuotes]);

  const queryFilter = (tableSearch || selectedSymbol).trim().toLowerCase();

  const filteredLive = useMemo(
    () =>
      LIVE_DEMAND_ROWS.map((r) => {
        const q = liveQuotes[r.symbol];
        if (!q) return r;
        const yieldPct = q.ltp > 0 && r.days > 0 ? (r.rentPerShare / q.ltp) * (365 / r.days) * 100 : r.yieldPct;
        return { ...r, spot: q.ltp, yieldPct };
      }).filter(
        (r) =>
          !queryFilter ||
          r.name.toLowerCase().includes(queryFilter) ||
          r.symbol.toLowerCase().includes(queryFilter)
      ),
    [queryFilter, liveQuotes]
  );

  const filteredMarket = useMemo(
    () =>
      MARKET_WATCH_ROWS.map((r) => {
        const q = liveQuotes[r.symbol];
        return q ? { ...r, spot: q.ltp } : r;
      }).filter(
        (r) =>
          !queryFilter ||
          r.name.toLowerCase().includes(queryFilter) ||
          r.symbol.toLowerCase().includes(queryFilter)
      ),
    [queryFilter, liveQuotes]
  );

  const filteredBorrow = useMemo(
    () =>
      BORROW_PICKS_ROWS.map((r) => {
        const q = liveQuotes[r.symbol];
        return q ? { ...r, spot: q.ltp } : r;
      }).filter(
        (r) =>
          !queryFilter ||
          r.name.toLowerCase().includes(queryFilter) ||
          r.symbol.toLowerCase().includes(queryFilter)
      ),
    [queryFilter, liveQuotes]
  );

  const liveEligibleHoldings = useMemo(
    () =>
      ELIGIBLE_HOLDINGS.map((h) => {
        const q = liveQuotes[h.symbol];
        return q ? { ...h, spot: q.ltp } : h;
      }),
    [liveQuotes]
  );

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const TENURE_EXPIRY_MAP = {
    series: '05 Jan 2027',
    month: '02 Feb 2027',
    long: '03 Aug 2027',
  };

  const openTicket = (mode, item) => {
    const defaultRent =
      item.rentPerShare ?? item.lastOffer ?? item.bestBid ?? item.suggestedRent ?? 0.5;
    const freeQty =
      typeof item.qtyHeld === 'number'
        ? Math.max(0, item.qtyHeld - (item.pledgedQty || 0))
        : null;
    const defaultQty =
      mode === 'BORROW'
        ? 1
        : freeQty !== null
          ? Math.max(1, freeQty)
          : 100;
    setTicketQty(String(defaultQty));
    setTicketRent(Number(defaultRent).toFixed(2));
    setTicketIsMarket(true);
    setTicketTenure('series');
    setTicketEstimatorOpen(false);
    setTicketError('');
    setQtyClampNotice('');
    setStaleQuotePrompt(null);
    setOrderTicket({ mode, item });
  };

  const finalizeOrderSubmit = (mode, item, qty, rent) => {
    const expiry = TENURE_EXPIRY_MAP[ticketTenure] || item.expiry || '05 Jan 2027';
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    const bestBid =
      item.bestBid ?? item.rentPerShare ?? item.lastOffer ?? item.suggestedRent ?? 0.5;
    const isInstantMatch = ticketIsMarket || (mode !== 'BORROW' && rent <= bestBid);

    const newOrder = {
      id: `ord-${Date.now().toString().slice(-4)}`,
      name: item.name,
      symbol: item.symbol,
      side: mode,
      expiry,
      qty,
      rentPerShare: rent,
      status: isInstantMatch ? 'Executed · NSE SLB' : 'Open on NSE SLB',
      time,
    };

    if (mode === 'BORROW') {
      const feesPayable = qty * rent;
      const marginReq = qty * (item.spot || 1000) * 1.25 + feesPayable;
      setAvailableFunds((prev) => Math.max(0, prev - marginReq));
    }

    if (isInstantMatch) {
      setPortfolio((prev) => [
        {
          id: `pos-${Date.now().toString().slice(-4)}`,
          name: item.name,
          symbol: item.symbol,
          side: mode === 'BORROW' ? 'BORROWED' : 'LENT',
          expiry,
          qty,
          rentPerShare: rent,
          status: 'Active',
        },
        ...prev,
      ]);
    }

    setOrders((prev) => [newOrder, ...prev]);
    setOrderTicket(null);
    setTicketError('');
    setQtyClampNotice('');
    setStaleQuotePrompt(null);

    if (isInstantMatch && mode !== 'BORROW') {
      setActiveTab('portfolio');
      setPortfolioSubTab('on_rent');
      notify(`Confirmed: ${qty} ${item.symbol} shares lent @ ₹${rent.toFixed(2)}/sh.`);
    } else {
      notify(`${mode} order for ${qty} ${item.symbol} @ ₹${rent.toFixed(2)} submitted.`);
    }
  };

  const submitTicket = (e) => {
    e.preventDefault();
    if (!orderTicket) return;
    setTicketError('');
    const qty = Math.max(1, Number(ticketQty) || 0);
    const baseFee =
      orderTicket.item.rentPerShare ??
      orderTicket.item.lastOffer ??
      orderTicket.item.bestBid ??
      orderTicket.item.suggestedRent ??
      0.5;
    const rent = ticketIsMarket ? Number(baseFee) : Math.max(0.05, Number(ticketRent) || 0);
    const { mode, item, stalePending } = orderTicket;

    if ((mode === 'OFFER' || mode === 'RENT') && typeof item.pledgedQty === 'number') {
      const freeQty = Math.max(0, item.qtyHeld - item.pledgedQty);
      if (qty > freeQty) {
        setTicketError(
          freeQty === 0
            ? `All ${item.qtyHeld} ${item.symbol} shares are pledged for margin collateral.`
            : `Only ${freeQty} unpledged shares are available to lend.`
        );
        return;
      }
    }

    if (!ticketIsMarket) {
      const tickRemainder = Math.round((rent * 100) % 5);
      if (tickRemainder !== 0) {
        setTicketError('Custom rent fee must be in ₹0.05 tick increments.');
        return;
      }
    }

    if (stalePending && !staleQuotePrompt) {
      const updatedBid = Number((baseFee * 0.86).toFixed(2));
      setStaleQuotePrompt({
        oldPrice: baseFee,
        newPrice: updatedBid,
      });
      return;
    }

    finalizeOrderSubmit(mode, item, qty, rent);
  };

  const cancelOrder = (id) => {
    setOrders((prev) => prev.filter((o) => o.id !== id));
    notify('Order cancelled.');
  };

  const recallPosition = (id) => {
    setPortfolio((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'Recall Requested' } : p))
    );
    notify('Early recall request submitted to clearing corporation.');
  };

  const lentPositions = portfolio.filter((p) => p.side === 'LENT');
  const borrowedPositions = portfolio.filter((p) => p.side === 'BORROWED');
  const activeLentIncome = lentPositions.reduce((acc, p) => acc + p.qty * p.rentPerShare, 0);
  const activeBorrowFees = borrowedPositions.reduce((acc, p) => acc + p.qty * p.rentPerShare, 0);
  const settledIncome = PAST_ORDERS.reduce((acc, p) => acc + p.grossPayout, 0);
  const sharesOnRent = lentPositions.reduce((acc, p) => acc + p.qty, 0);

  return (
    <div className="ex-shell">
      <header className="ex-header">
        <div className="ex-topbar">
          <div className="ex-brand-group">
            <button
              type="button"
              className="ex-logo-btn"
              onClick={onBackToLanding}
              title="Back to Drass overview"
            >
              {logo}
              <span>
                drass<i>.</i>
              </span>
            </button>
            <span className="brand-nubra">by nubra</span>

            <div className="ex-index-pill">
              <span className="ex-index-name">NIFTY 50</span>
              <b>{formatInr(niftyQuote.ltp)}</b>
              <span className={`ex-index-chg ${niftyQuote.change >= 0 ? 'pos' : 'neg'}`}>
                {niftyQuote.change >= 0 ? '+' : ''}
                {niftyQuote.change.toFixed(2)} ({niftyQuote.change >= 0 ? '+' : ''}
                {niftyQuote.pct.toFixed(2)}%)
              </span>
            </div>
          </div>

          <nav className="ex-top-nav" aria-label="Terminal workspace">
            <button type="button" onClick={onBackToLanding}>
              <ArrowLeft size={14} /> Overview
            </button>
            <button
              type="button"
              className={['live', 'market', 'offer', 'borrow'].includes(activeTab) ? 'active' : ''}
              onClick={() => setActiveTab('live')}
            >
              Rent Stocks
            </button>
            <button
              type="button"
              className={activeTab === 'portfolio' ? 'active' : ''}
              onClick={() => setActiveTab('portfolio')}
            >
              Portfolio
            </button>
            <button
              type="button"
              className={activeTab === 'orders' ? 'active' : ''}
              onClick={() => setActiveTab('orders')}
            >
              Orders
            </button>
          </nav>

          <div className="ex-top-actions">
            <button
              type="button"
              className="ex-refresh-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button
              type="button"
              className="ex-refresh-btn"
              onClick={() => refreshFeeds(true)}
              disabled={isRefreshing}
              title="Refresh live spot quotes & NSE SLB status"
              aria-label="Refresh live market feeds"
            >
              <RefreshCw size={13} className={isRefreshing ? 'spin' : ''} />
            </button>
            <span className={`ex-market-state ${spotFeedStatus.state === 'live' ? '' : 'is-warn'}`}>
              <span className="status-dot" />
              {spotFeedStatus.state === 'live' ? 'Live Spot' : 'NSE SLB'}
            </span>
            <button
              type="button"
              className="ex-avatar"
              onClick={() => onOpenAccountModal('account')}
              title={userEmail ? `Signed in as ${userEmail}` : 'Drass account'}
            >
              {(userEmail ? userEmail.slice(0, 2) : 'DR').toUpperCase()}
            </button>
            <ReviewerModeToggle />
          </div>
        </div>
      </header>

      <div className={`ex-body ${selectedStock ? 'has-detail' : ''}`}>
        <aside className="ex-sidebar" aria-label="Watchlist">
          <div className="ex-side-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search companies or symbols..."
              value={watchlistSearch}
              onChange={(e) => setWatchlistSearch(e.target.value)}
            />
          </div>

          <div className="ex-side-select-row">
            <select
              aria-label="Select watchlist"
              value={watchlistKey}
              onChange={(e) => setWatchlistKey(e.target.value)}
            >
              {Object.keys(WATCHLISTS).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <div className="ex-side-chips">
              {['1', '2', '3', 'F', 'δ'].map((c, idx) => (
                <button
                  type="button"
                  key={c}
                  className={idx === 0 ? 'active' : ''}
                  onClick={() => setWatchlistKey(idx === 1 ? 'SLBM High Yield' : 'Nifty 50')}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="ex-watchlist">
            {watchlistItems.map((item) => {
              const up = item.change >= 0;
              const isSelected = selectedSymbol === item.symbol;
              return (
                <button
                  type="button"
                  key={item.symbol}
                  className={`ex-watch-row ${isSelected ? 'selected' : ''}`}
                  onClick={() =>
                    setSelectedSymbol((prev) => (prev === item.symbol ? '' : item.symbol))
                  }
                >
                  <span className="ex-watch-bar" style={{ background: item.color }} />
                  <span className="ex-watch-sym">{item.symbol}</span>
                  <div className="ex-watch-price">
                    <b>{formatInr(item.ltp)}</b>
                    <small className={up ? 'pos' : 'neg'}>
                      {up ? '+' : ''}
                      {item.change.toFixed(2)} ({up ? '+' : ''}
                      {item.pct.toFixed(2)}%)
                    </small>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="ex-side-foot">
            <span>Name</span>
            <span>LTP / Chg%</span>
          </div>
        </aside>

        <main className="ex-main">
          <div className="ex-subnav">
            <div className="ex-subtabs" role="tablist" aria-label="SLBM exchange views">
              {[
                ['live', 'Live'],
                ['market', 'Market Watch'],
                ['offer', 'Make Offer'],
                ['borrow', 'Borrow Stocks'],
              ].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  role="tab"
                  aria-selected={activeTab === id}
                  className={activeTab === id ? 'active' : ''}
                  onClick={() => setActiveTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="ex-subtabs ex-subtabs-right">
              <button
                type="button"
                className={activeTab === 'portfolio' ? 'active' : ''}
                onClick={() => setActiveTab('portfolio')}
              >
                Rental Portfolio <span className="tab-count">{portfolio.length}</span>
              </button>
              <button
                type="button"
                className={activeTab === 'orders' ? 'active' : ''}
                onClick={() => setActiveTab('orders')}
              >
                Order Book <span className="tab-count">{orders.length}</span>
              </button>
              <button
                type="button"
                className={activeTab === 'past' ? 'active' : ''}
                onClick={() => setActiveTab('past')}
              >
                Past Orders
              </button>
            </div>
          </div>

          {bannerVisible && (
            <div className="ex-banner">
              <div className="ex-banner-left">
                <span className="ex-banner-icon">
                  <Sparkles size={15} />
                </span>
                <div>
                  <strong>Activate Renting of Stocks:</strong>{' '}
                  <span>
                    Earn up to <em>35% p.a.</em> in additional income by renting eligible shares in
                    your demat account.
                  </span>
                </div>
              </div>
              <div className="ex-banner-actions">
                <button
                  type="button"
                  className={`ex-activate-btn ${slbmActivated ? 'done' : ''}`}
                  onClick={() => {
                    setSlbmActivated(true);
                    notify('SLBM segment enabled on your Drass × Zanskar Securities demat.');
                  }}
                >
                  {slbmActivated ? (
                    <>
                      <Check size={14} /> Activated
                    </>
                  ) : (
                    'Activate Now'
                  )}
                </button>
                <button
                  type="button"
                  className="ex-banner-close"
                  onClick={() => setBannerVisible(false)}
                  aria-label="Dismiss activation banner"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {toastMsg && (
            <div className="ex-toast" role="status">
              <Check size={15} />
              <span>{toastMsg}</span>
            </div>
          )}

          {activeTab !== 'portfolio' && (
            <div className="ex-toolbar">
              <div className="ex-title-block">
                {activeTab === 'live' && (
                  <>
                    <h2>Live Now:</h2>
                    <span>Stocks in demand for renting right now</span>
                  </>
                )}
                {activeTab === 'market' && (
                  <>
                    <h2>Market Watch:</h2>
                    <span>Stock renting activity for today</span>
                  </>
                )}
                {activeTab === 'offer' && (
                  <>
                    <h2>Make Offer:</h2>
                    <span>Stocks in portfolio available for renting</span>
                  </>
                )}
                {activeTab === 'borrow' && (
                  <>
                    <h2>Borrow Picks:</h2>
                    <span>Stocks that can be borrowed based on Futures discount</span>
                  </>
                )}
                {activeTab === 'orders' && (
                  <>
                    <h2>Order Book:</h2>
                    <span>Open SLBM lending &amp; borrowing orders</span>
                  </>
                )}
                {activeTab === 'past' && (
                  <>
                    <h2>Past Orders:</h2>
                    <span>Settled &amp; returned SLBM contracts</span>
                  </>
                )}
                {selectedSymbol && (
                  <button
                    type="button"
                    className="ex-filter-tag"
                    onClick={() => setSelectedSymbol('')}
                  >
                    Filter: {selectedSymbol} <X size={12} />
                  </button>
                )}
              </div>

              {['live', 'market', 'borrow'].includes(activeTab) && (
                <div className="ex-table-search">
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder="Search stocks to rent or borrow"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                  />
                </div>
              )}

              {activeTab === 'offer' && (
                <div className="ex-offer-toggle">
                  <button
                    type="button"
                    className={!showEmptyOffer ? 'active' : ''}
                    onClick={() => setShowEmptyOffer(false)}
                  >
                    Eligible Holdings
                  </button>
                  <button
                    type="button"
                    className={showEmptyOffer ? 'active' : ''}
                    onClick={() => setShowEmptyOffer(true)}
                  >
                    Empty State
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'live' && (
            <div className="ex-table-wrap">
              <table className="ex-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th className="num">Qty in Demand</th>
                    <th className="num">Rent / share</th>
                    <th className="num">Earn upto</th>
                    <th className="num">Yield % p.a</th>
                    <th className="act">Take Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLive.map((row) => {
                    const earnUpto = row.qtyDemand * row.rentPerShare;
                    return (
                      <tr
                        key={row.id}
                        className={`ex-row-clickable ${selectedStock?.id === row.id ? 'is-active' : ''}`}
                        onClick={() => setSelectedStock(row)}
                      >
                        <td>
                          <div className="ex-name-cell">
                            <b>{row.name}</b>
                            <span className="expiry-pill">{row.expiry}</span>
                          </div>
                        </td>
                        <td className="num">{row.qtyDemand.toLocaleString('en-IN')}</td>
                        <td className="num">₹{row.rentPerShare.toFixed(2)}</td>
                        <td className="num">₹{formatInr(earnUpto)}</td>
                        <td className="num yield-col">{row.yieldPct.toFixed(2)}%</td>
                        <td className="act">
                          <button
                            type="button"
                            className="ex-act-btn primary-act"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTicket('RENT', row);
                            }}
                          >
                            Rent
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'market' && (
            <div className="ex-table-wrap">
              <table className="ex-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th className="num">Last Offer</th>
                    <th className="num">Avg Rent / Share</th>
                    <th className="num">Rented Qty</th>
                    <th className="num">Trade Value</th>
                    <th className="act">Take Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMarket.map((row) => (
                    <tr
                      key={row.id}
                      className={`ex-row-clickable ${selectedStock?.id === row.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedStock(row)}
                    >
                      <td>
                        <div className="ex-name-cell">
                          <b>{row.name}</b>
                          <span className="expiry-pill">{row.expiry}</span>
                        </div>
                      </td>
                      <td className="num">₹{row.lastOffer.toFixed(2)}</td>
                      <td className="num">₹{row.avgRent.toFixed(2)}</td>
                      <td className="num">{row.rentedQty.toLocaleString('en-IN')}</td>
                      <td className="num">₹{formatInr(row.tradeValue, 0)}</td>
                      <td className="act">
                        <div className="ex-act-pair">
                          <button
                            type="button"
                            className="ex-act-btn primary-act"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTicket('RENT', row);
                            }}
                          >
                            Rent
                          </button>
                          <button
                            type="button"
                            className="ex-act-btn warn-act"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTicket('OFFER', row);
                            }}
                          >
                            Offer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'offer' && (
            <div className="ex-offer-view">
              {showEmptyOffer ? (
                <div className="ex-empty-card">
                  <div className="ex-empty-icon">
                    <Layers3 size={26} />
                  </div>
                  <div>
                    <h3>Stocks not eligible for Rental</h3>
                    <p>
                      None of the holdings in this preview qualify for active SLBM demand yet. Earn
                      extra income by renting exchange-approved holdings.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="ex-table-wrap">
                  <table className="ex-table">
                    <thead>
                      <tr>
                        <th>Portfolio Holding</th>
                        <th className="num">Qty Held</th>
                        <th className="num">Spot Price</th>
                        <th className="num">Best Bid / Share</th>
                        <th className="num">Potential Income</th>
                        <th className="act">Take Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liveEligibleHoldings.map((h) => {
                        const pledged = h.pledgedQty || 0;
                        const freeQty = Math.max(0, h.qtyHeld - pledged);
                        return (
                          <tr
                            key={h.id}
                            className={`ex-row-clickable ${selectedStock?.id === h.id ? 'is-active' : ''}`}
                            onClick={() => setSelectedStock(h)}
                          >
                            <td>
                              <div className="ex-name-cell">
                                <div>
                                  <b>{h.name}</b>
                                  {pledged > 0 && (
                                    <span className="pledge-badge">
                                      {freeQty === 0
                                        ? `${pledged} Pledged`
                                        : `${freeQty} Free · ${pledged} Pledged`}
                                    </span>
                                  )}
                                </div>
                                <span className="expiry-pill">{h.expiry}</span>
                              </div>
                            </td>
                            <td className="num">{h.qtyHeld}</td>
                            <td className="num">₹{formatInr(h.spot)}</td>
                            <td className="num">₹{h.bestBid.toFixed(2)}</td>
                            <td className="num yield-col">₹{formatInr(h.qtyHeld * h.bestBid)}</td>
                            <td className="act">
                              <button
                                type="button"
                                className="ex-act-btn warn-act"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openTicket('OFFER', h);
                                }}
                              >
                                Make Offer
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="ex-explore-label">or, explore</div>
              <div className="ex-explore-grid">
                <button
                  type="button"
                  className="ex-explore-card"
                  onClick={() => setActiveTab('live')}
                >
                  <span>Invest in stocks in demand today</span>
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  className="ex-explore-card"
                  onClick={() => onOpenAccountModal('open')}
                >
                  <span>Transfer holdings to Drass for rental</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'borrow' && (
            <div className="ex-table-wrap">
              <table className="ex-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th className="num">Spot Price</th>
                    <th className="num">Fut Spread: Dec</th>
                    <th className="num">Fut Spread: Jan</th>
                    <th className="num">Fut Spread: Feb</th>
                    <th className="act">Take Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBorrow.map((row) => (
                    <tr
                      key={row.id}
                      className={`ex-row-clickable ${selectedStock?.id === row.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedStock(row)}
                    >
                      <td>
                        <b>{row.name}</b>
                      </td>
                      <td className="num">₹{formatInr(row.spot)}</td>
                      <td className="num">
                        <SpreadCell spread={row.dec} />
                      </td>
                      <td className="num">
                        <SpreadCell spread={row.jan} />
                      </td>
                      <td className="num">
                        <SpreadCell spread={row.feb} />
                      </td>
                      <td className="act">
                        <button
                          type="button"
                          className="ex-act-btn borrow-act"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTicket('BORROW', row);
                          }}
                        >
                          Borrow
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="rp-view">
              <div className="rp-summary-card">
                <div className="rp-summary-head">
                  <h2>Rental Portfolio:</h2>
                  <div className="rp-head-controls">
                    <div className="ex-offer-toggle">
                      <button
                        type="button"
                        className={!showEmptyPortfolio ? 'active' : ''}
                        onClick={() => setShowEmptyPortfolio(false)}
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        className={showEmptyPortfolio ? 'active' : ''}
                        onClick={() => setShowEmptyPortfolio(true)}
                      >
                        Empty State
                      </button>
                    </div>
                    <button
                      type="button"
                      className="rp-eye-btn"
                      onClick={() => setHidePortfolioValues((v) => !v)}
                      aria-label={hidePortfolioValues ? 'Show portfolio amounts' : 'Hide portfolio amounts'}
                      title={hidePortfolioValues ? 'Show values' : 'Hide values'}
                    >
                      {hidePortfolioValues ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="rp-kpis">
                  <div className="rp-kpi">
                    <span>Rental Income till date</span>
                    <b>
                      {hidePortfolioValues
                        ? '₹ •••••'
                        : `₹ ${formatInr(showEmptyPortfolio ? 0 : settledIncome)}`}
                    </b>
                  </div>
                  <div className="rp-kpi">
                    <span>Is Earning</span>
                    <b className={!showEmptyPortfolio && activeLentIncome > 0 ? 'pos' : ''}>
                      {hidePortfolioValues
                        ? '₹ •••••'
                        : `₹ ${formatInr(showEmptyPortfolio ? 0 : activeLentIncome)}`}
                    </b>
                  </div>
                  <div className="rp-kpi">
                    <span>Shares on Rent</span>
                    <b>
                      {hidePortfolioValues
                        ? '•••'
                        : (showEmptyPortfolio ? 0 : sharesOnRent).toLocaleString('en-IN')}
                    </b>
                  </div>
                </div>
              </div>

              <div className="rp-subtabs" role="tablist" aria-label="Rental portfolio sections">
                {[
                  ['on_rent', 'On Rent'],
                  ['borrowed', 'Borrowed'],
                  ['pnl', 'P&L'],
                  ['earnings', 'Earnings'],
                ].map(([id, label]) => (
                  <button
                    type="button"
                    key={id}
                    role="tab"
                    aria-selected={portfolioSubTab === id}
                    className={portfolioSubTab === id ? 'active' : ''}
                    onClick={() => setPortfolioSubTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {portfolioSubTab === 'on_rent' && (
                showEmptyPortfolio || lentPositions.length === 0 ? (
                  <div className="ex-empty-card">
                    <div className="ex-empty-icon">
                      <Layers3 size={26} />
                    </div>
                    <div>
                      <h3>No Stocks are Rented Out</h3>
                      <p>Stocks that you rent out to others will appear here with rental income.</p>
                    </div>
                  </div>
                ) : (
                  <div className="ex-table-wrap">
                    <table className="ex-table">
                      <thead>
                        <tr>
                          <th>Stock</th>
                          <th>Side</th>
                          <th className="num">Qty</th>
                          <th className="num">Rent / Share</th>
                          <th className="num">Gross Income</th>
                          <th>Status</th>
                          <th className="act">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lentPositions.map((pos) => (
                          <tr key={pos.id}>
                            <td>
                              <div className="ex-name-cell">
                                <b>{pos.name}</b>
                                <span className="expiry-pill">{pos.expiry}</span>
                              </div>
                            </td>
                            <td>
                              <span className="side-pill pos">{pos.side}</span>
                            </td>
                            <td className="num">{pos.qty}</td>
                            <td className="num">₹{pos.rentPerShare.toFixed(2)}</td>
                            <td className="num yield-col">
                              {hidePortfolioValues ? '₹ •••' : `₹${formatInr(pos.qty * pos.rentPerShare)}`}
                            </td>
                            <td>{pos.status}</td>
                            <td className="act">
                              <button
                                type="button"
                                className="ex-act-btn"
                                disabled={pos.status !== 'Active'}
                                onClick={() => recallPosition(pos.id)}
                              >
                                {pos.status === 'Active' ? 'Recall' : 'Requested'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {portfolioSubTab === 'borrowed' && (
                showEmptyPortfolio || borrowedPositions.length === 0 ? (
                  <div className="ex-empty-card">
                    <div className="ex-empty-icon">
                      <Layers3 size={26} />
                    </div>
                    <div>
                      <h3>No Stocks Borrowed</h3>
                      <p>
                        Shares you borrow from the SLBM Borrow Picks desk will appear here with
                        return dates.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="ex-table-wrap">
                    <table className="ex-table">
                      <thead>
                        <tr>
                          <th>Stock</th>
                          <th>Side</th>
                          <th className="num">Qty</th>
                          <th className="num">Fee / Share</th>
                          <th className="num">Fee Paid</th>
                          <th>Return Series</th>
                        </tr>
                      </thead>
                      <tbody>
                        {borrowedPositions.map((pos) => (
                          <tr key={pos.id}>
                            <td>
                              <b>{pos.name}</b>
                            </td>
                            <td>
                              <span className="side-pill">{pos.side}</span>
                            </td>
                            <td className="num">{pos.qty}</td>
                            <td className="num">₹{pos.rentPerShare.toFixed(2)}</td>
                            <td className="num">₹{formatInr(pos.qty * pos.rentPerShare)}</td>
                            <td>
                              <span className="expiry-pill">{pos.expiry}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {portfolioSubTab === 'pnl' && (
                <div className="rp-pnl-grid">
                  <div className="rp-pnl-box">
                    <span>Realized Rental Income</span>
                    <b className="pos">
                      {hidePortfolioValues ? '₹ •••' : `₹${formatInr(showEmptyPortfolio ? 0 : settledIncome)}`}
                    </b>
                  </div>
                  <div className="rp-pnl-box">
                    <span>Active Accrued Earnings</span>
                    <b className="pos">
                      {hidePortfolioValues ? '₹ •••' : `₹${formatInr(showEmptyPortfolio ? 0 : activeLentIncome)}`}
                    </b>
                  </div>
                  <div className="rp-pnl-box">
                    <span>Borrowing Fees Paid</span>
                    <b className={activeBorrowFees > 0 ? 'neg' : ''}>
                      {hidePortfolioValues ? '₹ •••' : `₹${formatInr(showEmptyPortfolio ? 0 : activeBorrowFees)}`}
                    </b>
                  </div>
                  <div className="rp-pnl-box">
                    <span>Net SLBM P&amp;L</span>
                    <b className="pos">
                      {hidePortfolioValues
                        ? '₹ •••'
                        : `₹${formatInr(showEmptyPortfolio ? 0 : settledIncome + activeLentIncome - activeBorrowFees)}`}
                    </b>
                  </div>
                </div>
              )}

              {portfolioSubTab === 'earnings' && (
                <div className="ex-table-wrap">
                  <table className="ex-table">
                    <thead>
                      <tr>
                        <th>Stock</th>
                        <th>Series</th>
                        <th className="num">Qty</th>
                        <th className="num">Rent / Share</th>
                        <th className="num">Credited Payout</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PAST_ORDERS.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <b>{p.name}</b>
                          </td>
                          <td>
                            <span className="expiry-pill">{p.expiry}</span>
                          </td>
                          <td className="num">{p.qty}</td>
                          <td className="num">₹{p.rentPerShare.toFixed(2)}</td>
                          <td className="num yield-col">
                            {hidePortfolioValues ? '₹ •••' : `₹${formatInr(p.grossPayout)}`}
                          </td>
                          <td>{p.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="ex-explore-label">or, explore</div>
              <div className="ex-explore-grid">
                <button
                  type="button"
                  className="ex-explore-card"
                  onClick={() => setActiveTab('live')}
                >
                  <span>Invest in stocks in demand today</span>
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  className="ex-explore-card"
                  onClick={() => onOpenAccountModal('open')}
                >
                  <span>Transfer holdings to Drass for rental</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="ex-table-wrap">
              <table className="ex-table">
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Type</th>
                    <th className="num">Qty</th>
                    <th className="num">Rent / Share</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th className="act">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="ex-empty-row">
                        No open SLBM orders. Click Rent, Offer, or Borrow on any scrip to place an
                        order.
                      </td>
                    </tr>
                  ) : (
                    orders.map((ord) => (
                      <tr key={ord.id}>
                        <td>
                          <div className="ex-name-cell">
                            <b>{ord.name}</b>
                            <span className="expiry-pill">{ord.expiry}</span>
                          </div>
                        </td>
                        <td>
                          <span className="side-pill">{ord.side}</span>
                        </td>
                        <td className="num">{ord.qty}</td>
                        <td className="num">₹{ord.rentPerShare.toFixed(2)}</td>
                        <td className="num">{ord.time}</td>
                        <td>
                          <span className={`ord-status-text ${ord.unmatched ? 'neg' : ''}`}>
                            {ord.status}
                          </span>
                          {ord.reason && <small className="ord-reason">{ord.reason}</small>}
                        </td>
                        <td className="act">
                          {ord.unmatched ? (
                            <div className="ex-act-pair">
                              <button
                                type="button"
                                className="ex-act-btn primary-act"
                                onClick={() =>
                                  openTicket(ord.side, {
                                    id: ord.id,
                                    name: ord.name,
                                    symbol: ord.symbol,
                                    expiry: '02 Feb 2027',
                                    rentPerShare: Number((ord.rentPerShare * 0.85).toFixed(2)),
                                    spot: 1624,
                                  })
                                }
                              >
                                Re-offer
                              </button>
                              <button
                                type="button"
                                className="ex-act-btn neg-act"
                                onClick={() => cancelOrder(ord.id)}
                              >
                                Dismiss
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="ex-act-btn neg-act"
                              onClick={() => cancelOrder(ord.id)}
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'past' && (
            <div className="ex-table-wrap">
              <table className="ex-table">
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Side</th>
                    <th className="num">Qty</th>
                    <th className="num">Rent / Share</th>
                    <th className="num">Gross Payout</th>
                    <th>Settlement</th>
                  </tr>
                </thead>
                <tbody>
                  {PAST_ORDERS.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="ex-name-cell">
                          <b>{p.name}</b>
                          <span className="expiry-pill">{p.expiry}</span>
                        </div>
                      </td>
                      <td>
                        <span className="side-pill pos">{p.side}</span>
                      </td>
                      <td className="num">{p.qty}</td>
                      <td className="num">₹{p.rentPerShare.toFixed(2)}</td>
                      <td className="num yield-col">₹{formatInr(p.grossPayout)}</td>
                      <td>{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>

        {selectedStock && (() => {
          const liveQuote = liveQuotes[selectedStock.symbol];
          const spot = liveQuote?.ltp ?? selectedStock.spot ?? 1000;
          const spotChg = liveQuote?.change ?? 0;
          const spotPct = liveQuote?.pct ?? 0;
          const rentPrice =
            selectedStock.rentPerShare ??
            selectedStock.lastOffer ??
            selectedStock.bestBid ??
            selectedStock.suggestedRent ??
            1.0;
          const days = selectedStock.days ?? 27;
          const expiry = selectedStock.expiry || '5 Jan 2027';
          const demandShares = selectedStock.qtyDemand ?? selectedStock.rentedQty ?? 0;
          const earnAtPct =
            selectedStock.yieldPct ??
            (spot > 0 && days > 0 ? (rentPrice / spot) * (365 / days) * 100 : 0);
          const rentalSpotPct = spot > 0 ? (rentPrice / spot) * 100 : 0;
          const holding = ELIGIBLE_HOLDINGS.find((h) => h.symbol === selectedStock.symbol);
          const heldQty = holding ? holding.qtyHeld : 0;
          const depth = buildMarketDepth(selectedStock);

          return (
            <aside className="ex-detail-sidebar" aria-label="Selected stock SLBM detail">
              <button
                type="button"
                className="ex-hide-tab"
                onClick={() => setSelectedStock(null)}
                aria-label="Hide stock details"
              >
                <span>Hide</span>
                <ChevronsRight size={14} />
              </button>

              <div className="ds-scroll">
                <div className="ds-head">
                  <div className="ds-title-row">
                    <h3>{selectedStock.name}</h3>
                    <span className="slb-sym-tag">{selectedStock.symbol}</span>
                  </div>
                  <div className="ds-quote-row">
                    <b>{rentPrice.toFixed(2)}</b>
                    <span className="pos">
                      +0.00 (0.00%) <ArrowUpRight size={13} />
                    </span>
                  </div>
                  <div className="ds-meta-row">
                    <span className="slb-seg-badge">
                      <span className="status-dot" /> NSE SLB
                    </span>
                    <span className="ds-until">Until: {expiry}</span>
                  </div>
                </div>

                <div className="ds-card">
                  <div className="ds-card-title">Live Demand</div>
                  <div className="ds-demand-grid">
                    <div>
                      <span>Shares</span>
                      <b>
                        <Briefcase size={13} /> {demandShares.toLocaleString('en-IN')}
                      </b>
                    </div>
                    <div>
                      <span>Price</span>
                      <b>{rentPrice.toFixed(2)}/sh</b>
                    </div>
                    <div>
                      <span>Period</span>
                      <b>{days} days</b>
                    </div>
                    <div>
                      <span>Earn at</span>
                      <b className="pos">{earnAtPct.toFixed(2)}% p.a</b>
                    </div>
                  </div>
                  <div className="ds-return-banner">
                    <b>Return Date:</b> Stocks will return to portfolio after {expiry}
                  </div>
                </div>

                <div className="ds-card">
                  <div className="ds-card-title">Market Depth</div>
                  <div className="ds-depth-cols">
                    <div className="ds-depth-side">
                      <span className="ds-depth-head">Borrowing at</span>
                      <div className="ds-depth-hdr">
                        <span>Orders</span>
                        <span>Qty</span>
                        <span>Bid</span>
                      </div>
                      {depth.rows.map((r, idx) => (
                        <div className="ds-depth-row" key={`b-${idx}`}>
                          <span>{r.bidOrders}</span>
                          <span className="neg">{r.bidQty}</span>
                          <span className="neg">{r.bidPrice.toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="ds-depth-total">
                        <span>Total</span>
                        <b>{depth.totalBid}</b>
                      </div>
                    </div>

                    <div className="ds-depth-side">
                      <span className="ds-depth-head">Renting at</span>
                      <div className="ds-depth-hdr">
                        <span>Ask</span>
                        <span>Qty</span>
                        <span>Orders</span>
                      </div>
                      {depth.rows.map((r, idx) => (
                        <div className="ds-depth-row" key={`a-${idx}`}>
                          <span className="pos">{r.askPrice.toFixed(2)}</span>
                          <span className="pos">{r.askQty}</span>
                          <span>{r.askOrders}</span>
                        </div>
                      ))}
                      <div className="ds-depth-total">
                        <b>{depth.totalAsk}</b>
                        <span>Total</span>
                      </div>
                    </div>
                  </div>

                  <div className="ds-ohlc-grid">
                    <div>
                      <span>Open</span>
                      <b>{depth.open.toFixed(2)}</b>
                    </div>
                    <div>
                      <span>High</span>
                      <b>{depth.high.toFixed(2)}</b>
                    </div>
                    <div>
                      <span>Low</span>
                      <b>{depth.low.toFixed(2)}</b>
                    </div>
                    <div>
                      <span>Prev. Close</span>
                      <b>{depth.prevClose.toFixed(2)}</b>
                    </div>
                  </div>

                  <div className="ds-spot-grid">
                    <div>
                      <span>Spot Price</span>
                      <b>
                        {formatInr(spot)}{' '}
                        <em className={spotChg >= 0 ? 'pos' : 'neg'}>
                          {spotChg >= 0 ? '+' : ''}
                          {spotChg.toFixed(2)} ({spotChg >= 0 ? '+' : ''}
                          {spotPct.toFixed(2)}%)
                        </em>
                      </b>
                    </div>
                    <div>
                      <span>Rental Price</span>
                      <b>{rentalSpotPct.toFixed(2)}% of spot</b>
                    </div>
                  </div>

                  <div className="ds-holdings-note">
                    <span>In Holdings:</span>
                    <small>
                      {heldQty > 0
                        ? `${heldQty} shares of ${selectedStock.symbol} held in demat account.`
                        : '0 shares of this stock in demat account at the moment.'}
                    </small>
                  </div>
                </div>
              </div>

              <div className="ds-actions">
                <button
                  type="button"
                  className="ds-btn rent"
                  onClick={() => openTicket('RENT', selectedStock)}
                >
                  Rent
                </button>
                <button
                  type="button"
                  className="ds-btn borrow"
                  onClick={() => openTicket('BORROW', selectedStock)}
                >
                  Borrow
                </button>
              </div>
            </aside>
          );
        })()}
      </div>

      {orderTicket && (() => {
        const isBorrow = orderTicket.mode === 'BORROW';
        const spot = orderTicket.item.spot || 1000;
        const marketFee =
          orderTicket.item.bestBid ??
          orderTicket.item.rentPerShare ??
          orderTicket.item.lastOffer ??
          orderTicket.item.suggestedRent ??
          18.5;
        const pledgedQty = orderTicket.item.pledgedQty || 0;
        const hasHoldingBounds = typeof orderTicket.item.qtyHeld === 'number';
        const maxFreeQty = hasHoldingBounds
          ? Math.max(0, orderTicket.item.qtyHeld - pledgedQty)
          : 500;
        const qtyNum = Math.max(1, Number(ticketQty) || 0);
        const unitFee = ticketIsMarket
          ? Number(marketFee)
          : Math.max(0.05, Number(ticketRent) || 0);
        const grossPayout = qtyNum * unitFee;
        const estCharges = isBorrow ? 0 : Math.min(grossPayout * 0.02, 20);
        const netPayout = Math.max(0, grossPayout - estCharges);
        const marginRequired = isBorrow ? qtyNum * spot * 1.25 + grossPayout : 0;
        const shortfall = isBorrow ? Math.max(0, marginRequired - availableFunds) : 0;
        const discountPct = spot > 0 ? Math.max(0, ((spot - unitFee) / spot) * 100) : 0;
        const upfrontPct = spot > 0 ? (unitFee / spot) * 100 : 0;
        const isAboveBestBid = !isBorrow && !ticketIsMarket && unitFee > Number(marketFee);
        const returnDate =
          ticketTenure === 'series'
            ? orderTicket.item.expiry || TENURE_EXPIRY_MAP.series
            : TENURE_EXPIRY_MAP[ticketTenure];

        const handleQtyChange = (rawVal) => {
          if (rawVal === '') {
            setTicketQty('');
            setQtyClampNotice('');
            return;
          }
          const num = Math.max(1, Math.floor(Number(rawVal) || 1));
          if (hasHoldingBounds && num > maxFreeQty) {
            setTicketQty(String(maxFreeQty));
            setQtyClampNotice(`Only ${maxFreeQty} unpledged shares are available to lend.`);
          } else {
            setTicketQty(String(num));
            setQtyClampNotice('');
          }
        };

        return (
          <div className="modal-backdrop" onClick={() => setOrderTicket(null)} role="presentation">
            <div
              className="modal slb-ticket-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ticket-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="slb-ticket-head">
                <div>
                  <div className="slb-ticket-title-row">
                    <h3 id="ticket-title">{orderTicket.item.name}</h3>
                    <span className="slb-sym-tag">{orderTicket.item.symbol}</span>
                  </div>
                  <div className="slb-ticket-quote">
                    <b>₹{unitFee.toFixed(2)}</b>
                    <span className="pos">+0.00 (0.00%)</span>
                    <span className="slb-seg-badge">
                      <span className="status-dot" /> NSE SLB
                    </span>
                  </div>
                </div>
                <div className="slb-ticket-head-right">
                  <span className="slb-until-note">Until: {returnDate}</span>
                  <button
                    type="button"
                    className="modal-close slb-close-inline"
                    onClick={() => setOrderTicket(null)}
                    aria-label="Close order ticket"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              <div className="slb-mode-bar">
                <div className="slb-pricing-tabs">
                  <button
                    type="button"
                    className={`slb-mode-tab-btn ${ticketIsMarket ? 'active' : ''} ${isBorrow ? 'borrow' : ''}`}
                    onClick={() => {
                      setTicketIsMarket(true);
                      setTicketRent(Number(marketFee).toFixed(2));
                      setTicketError('');
                    }}
                  >
                    Match Best Bid (₹{Number(marketFee).toFixed(2)}/sh)
                  </button>
                  <button
                    type="button"
                    className={`slb-mode-tab-btn ${!ticketIsMarket ? 'active' : ''} ${isBorrow ? 'borrow' : ''}`}
                    onClick={() => {
                      setTicketIsMarket(false);
                      setTicketError('');
                    }}
                  >
                    Custom Fee
                  </button>
                </div>

                <div className="slb-mode-right">
                  <button
                    type="button"
                    className="slb-switch-wrap"
                    onClick={() =>
                      setOrderTicket((prev) => ({
                        ...prev,
                        mode: prev.mode === 'BORROW' ? 'OFFER' : 'BORROW',
                      }))
                    }
                    aria-label="Switch between Rent and Borrow"
                  >
                    <span className={!isBorrow ? 'active-label' : ''}>Lend</span>
                    <span className={`slb-switch-track ${isBorrow ? 'is-borrow' : ''}`}>
                      <span className="slb-switch-thumb" />
                    </span>
                    <span className={isBorrow ? 'active-label' : ''}>Borrow</span>
                  </button>

                  <button
                    type="button"
                    className={`slb-est-toggle ${ticketEstimatorOpen ? 'active' : ''}`}
                    onClick={() => setTicketEstimatorOpen((v) => !v)}
                    title="Order Estimator"
                    aria-label="Toggle order estimator"
                  >
                    <SlidersHorizontal size={14} />
                  </button>
                </div>
              </div>

              {!ticketIsMarket && (
                <div className="slb-depth-strip">
                  <span>Top Borrower Bids:</span>
                  <b>
                    ₹{Number(marketFee).toFixed(2)} (120 qty) · ₹
                    {Math.max(0.05, Number(marketFee) - 0.4).toFixed(2)} (300 qty)
                  </b>
                </div>
              )}

              {pledgedQty > 0 && (
                <div className="slb-split-pill-row">
                  <span className="slb-split-pill">
                    <b className="pos">{maxFreeQty} Free</b>
                    <span>·</span>
                    <b className="warn-text">{pledgedQty} Pledged for Margin</b>
                  </span>
                </div>
              )}

              <form onSubmit={submitTicket}>
                <div className="slb-tenure-row">
                  <span className="slb-tenure-label">Tenure:</span>
                  {[
                    ['series', '1M · 05 Jan'],
                    ['month', '2M · 02 Feb'],
                    ['long', '3M · 03 Aug'],
                  ].map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      className={`slb-tenure-pill ${ticketTenure === key ? 'active' : ''}`}
                      onClick={() => setTicketTenure(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="slb-order-grid">
                  <div className="slb-field">
                    <label htmlFor="slb-qty-input">
                      Quantity {hasHoldingBounds ? `(Max ${maxFreeQty})` : ''}
                    </label>
                    <div className="slb-input-box slb-stepper-box">
                      <input
                        id="slb-qty-input"
                        type="number"
                        min="1"
                        max={hasHoldingBounds ? maxFreeQty : undefined}
                        step="1"
                        required
                        value={ticketQty}
                        onChange={(e) => handleQtyChange(e.target.value)}
                      />
                      <div className="slb-stepper-btns">
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => handleQtyChange(String(qtyNum + 1))}
                        >
                          <ChevronUp size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => handleQtyChange(String(Math.max(1, qtyNum - 1)))}
                        >
                          <ChevronDown size={13} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      className="slb-slider"
                      min="1"
                      max={Math.max(1, maxFreeQty)}
                      value={Math.min(qtyNum, Math.max(1, maxFreeQty))}
                      onChange={(e) => handleQtyChange(e.target.value)}
                      aria-label="Quantity slider"
                    />
                  </div>

                  <div className="slb-field">
                    <label>{ticketIsMarket ? 'Best Bid Price' : 'Custom Fee (₹/sh)'}</label>
                    <div
                      className={`slb-input-box ${ticketIsMarket ? 'locked' : 'slb-stepper-box'}`}
                    >
                      {ticketIsMarket ? (
                        <>
                          <span className="slb-market-text">₹{Number(marketFee).toFixed(2)}</span>
                          <Lock size={13} className="slb-lock-ico" />
                        </>
                      ) : (
                        <>
                          <input
                            type="number"
                            min="0.05"
                            step="0.05"
                            required
                            aria-label="Custom rent per share"
                            value={ticketRent}
                            onChange={(e) => setTicketRent(e.target.value)}
                          />
                          <div className="slb-stepper-btns">
                            <button
                              type="button"
                              aria-label="Increase rent per share"
                              onClick={() =>
                                setTicketRent((v) =>
                                  Math.max(0.05, (Number(v) || 0) + 0.05).toFixed(2)
                                )
                              }
                            >
                              <ChevronUp size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Decrease rent per share"
                              onClick={() =>
                                setTicketRent((v) =>
                                  Math.max(0.05, (Number(v) || 0.05) - 0.05).toFixed(2)
                                )
                              }
                            >
                              <ChevronDown size={13} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="slb-field">
                    <label>Shares returned after</label>
                    <div className="slb-input-box locked">
                      <span>{returnDate}</span>
                      <Lock size={13} className="slb-lock-ico" />
                    </div>
                  </div>

                  <div className="slb-field slb-submit-col">
                    <button
                      type="submit"
                      disabled={shortfall > 0}
                      className={`slb-submit-btn ${isBorrow ? 'borrow' : isAboveBestBid ? 'warn-submit' : 'rent'}`}
                    >
                      {isBorrow
                        ? 'Borrow'
                        : isAboveBestBid
                          ? 'Place Limit Order Anyway'
                          : `Lend & Earn ₹${formatInr(netPayout)}`}
                    </button>
                  </div>
                </div>

                {qtyClampNotice && (
                  <div className="slb-clamp-helper">{qtyClampNotice}</div>
                )}

                {pledgedQty > 0 && (
                  <div className="slb-unpledge-row">
                    <button
                      type="button"
                      className="slb-unpledge-link"
                      onClick={() => setUnpledgeSheetOpen(true)}
                    >
                      Want to lend more? Unpledge shares (takes 1 trading day)
                    </button>
                  </div>
                )}

                {isAboveBestBid && (
                  <div className="slb-amber-card">
                    <span>
                      Above best borrower bid of ₹{Number(marketFee).toFixed(2)} — likely to stay
                      unmatched.
                    </span>
                    <button
                      type="button"
                      className="slb-accept-quote-btn"
                      onClick={() => {
                        setTicketRent(Number(marketFee).toFixed(2));
                        setTicketError('');
                      }}
                    >
                      Use ₹{Number(marketFee).toFixed(2)} (Instant Fill)
                    </button>
                  </div>
                )}

                {ticketError && (
                  <div className="slb-insufficient-row slb-error-banner">
                    <span>{ticketError}</span>
                  </div>
                )}

                {staleQuotePrompt && (
                  <div className="slb-stale-banner">
                    <div>
                      <b>Quote updated on NSE SLB</b>
                      <span>
                        Best bid moved from ₹{staleQuotePrompt.oldPrice.toFixed(2)} to ₹
                        {staleQuotePrompt.newPrice.toFixed(2)} while this ticket was open.
                      </span>
                    </div>
                    <button
                      type="button"
                      className="slb-accept-quote-btn"
                      onClick={() => {
                        setTicketIsMarket(false);
                        setTicketRent(staleQuotePrompt.newPrice.toFixed(2));
                        finalizeOrderSubmit(
                          orderTicket.mode,
                          orderTicket.item,
                          qtyNum,
                          staleQuotePrompt.newPrice
                        );
                      }}
                    >
                      Accept ₹{staleQuotePrompt.newPrice.toFixed(2)} &amp; Submit
                    </button>
                  </div>
                )}

                <div className="slb-payout-card">
                  <div>
                    <span>Gross Rental ({qtyNum} × ₹{unitFee.toFixed(2)})</span>
                    <b>₹{formatInr(grossPayout)}</b>
                  </div>
                  <div>
                    <span>Drass Brokerage</span>
                    <b className="pos">₹0.00</b>
                  </div>
                  {!isBorrow && (
                    <div>
                      <span>Est. DP &amp; Exchange Fees</span>
                      <b>-₹{formatInr(estCharges)}</b>
                    </div>
                  )}
                  <div className="slb-payout-total">
                    <span>{isBorrow ? 'Borrow Fee + Margin' : 'Est. Net Payout'}</span>
                    <b className="pos">
                      ₹{formatInr(isBorrow ? marginRequired : netPayout)}
                    </b>
                  </div>
                </div>

                <div className="slb-info-bar">
                  <Info size={15} />
                  {isBorrow ? (
                    <span>
                      Borrow at <b>{discountPct.toFixed(2)}%</b> discount to spot price. LTP is ₹
                      {formatInr(spot)}, you pay <b>{upfrontPct.toFixed(2)}%</b> upfront plus
                      collateral margin.
                    </span>
                  ) : (
                    <span>
                      LTP is ₹{formatInr(spot)}; shares remain in your demat under clearing
                      corporation protection.
                    </span>
                  )}
                </div>

                {ticketEstimatorOpen && (
                  <div className="slb-estimator-box">
                    <div>
                      <span>Contract Notional</span>
                      <b>₹{formatInr(qtyNum * spot)}</b>
                    </div>
                    <div>
                      <span>Lending / Borrow Rate</span>
                      <b>₹{unitFee.toFixed(2)} / share</b>
                    </div>
                    <div>
                      <span>Brokerage (Drass)</span>
                      <b className="pos">₹0.00</b>
                    </div>
                  </div>
                )}

                {isBorrow && (
                  <div className="slb-footer-stats">
                    <div className="slb-stat-pair">
                      <span>
                        Fees Payable: <b>₹{formatInr(grossPayout)}</b>
                      </span>
                      <span>
                        Margin: <b>₹{formatInr(marginRequired)}</b>
                      </span>
                    </div>
                    <div className="slb-stat-pair">
                      <span>
                        Available: <b>₹{formatInr(availableFunds)}</b>
                      </span>
                    </div>
                  </div>
                )}

                {shortfall > 0 && (
                  <div className="slb-insufficient-row">
                    <span>Fund limit insufficient by: ₹{formatInr(shortfall)}</span>
                    <button
                      type="button"
                      className="slb-add-money-btn"
                      onClick={() =>
                        setAvailableFunds((v) => v + Math.ceil(shortfall / 1000) * 1000 + 5000)
                      }
                    >
                      <Plus size={14} /> Add Money
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        );
      })()}

      {unpledgeSheetOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setUnpledgeSheetOpen(false)}
          role="presentation"
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unpledge-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setUnpledgeSheetOpen(false)}
              aria-label="Close unpledge info"
            >
              <X size={18} />
            </button>
            <div className="eyebrow">
              <span /> MARGIN &amp; PLEDGE RELEASE
            </div>
            <h3 id="unpledge-title">Unpledge shares to lend</h3>
            <p className="modal-desc">
              Shares pledged as collateral for F&amp;O margin cannot be lent under NSE SLB rules
              until released. Submitting an unpledge request frees your shares and updates
              collateral margin on a <b>T+1 trading day</b> settlement cycle.
            </p>
            <div className="modal-account-actions">
              <button
                type="button"
                className="primary"
                onClick={() => setUnpledgeSheetOpen(false)}
              >
                Got it
              </button>
              <button
                type="button"
                className="ex-act-btn"
                onClick={() => {
                  setUnpledgeSheetOpen(false);
                  setOrderTicket(null);
                  setActiveTab('offer');
                  notify('Viewing pledged and unencumbered demat holdings.');
                }}
              >
                Go to Pledged Holdings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
