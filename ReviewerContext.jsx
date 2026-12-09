import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

export const REVIEWER_SCENARIOS = [
  { id: 'happy', label: 'Happy Path', subtitle: 'Standard flow' },
  { id: 'edge1', label: 'Edge 1: Pledged Conflict', subtitle: 'Pre-order' },
  { id: 'edge2', label: 'Edge 2: Custom Fee', subtitle: 'In-order' },
  { id: 'edge3', label: 'Edge 3: Stale Price', subtitle: 'At-submit' },
  { id: 'edge4', label: 'Edge 4: Unmatched EOD', subtitle: 'Post-order' },
];

const ReviewerContext = createContext({
  activeScenario: 'happy',
  scenarioTrigger: 0,
  selectScenario: () => {},
});

export function ReviewerProvider({ children }) {
  const [activeScenario, setActiveScenario] = useState('happy');
  const [scenarioTrigger, setScenarioTrigger] = useState(0);

  const selectScenario = (id) => {
    setActiveScenario(id);
    setScenarioTrigger((n) => n + 1);
  };

  return (
    <ReviewerContext.Provider value={{ activeScenario, scenarioTrigger, selectScenario }}>
      {children}
    </ReviewerContext.Provider>
  );
}

export function useReviewer() {
  return useContext(ReviewerContext);
}

export function ReviewerModeToggle() {
  const { activeScenario, selectScenario } = useReviewer();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handlePick = (id) => {
    selectScenario(id);
    setOpen(false);
  };

  return (
    <div className="rev-float-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`rev-pill-btn ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className={`rev-active-dot ${activeScenario !== 'happy' ? 'is-edge' : ''}`} />
        <span>Reviewer Mode</span>
        <ChevronDown size={13} className={`rev-caret ${open ? 'is-open' : ''}`} />
      </button>

      {open && (
        <div className="rev-popover" role="menu" aria-label="Reviewer scenarios">
          {REVIEWER_SCENARIOS.map((sc) => {
            const active = activeScenario === sc.id;
            return (
              <button
                type="button"
                role="menuitemradio"
                aria-checked={active}
                key={sc.id}
                className={`rev-scenario-pill ${active ? 'active' : ''}`}
                onClick={() => handlePick(sc.id)}
              >
                <span className="rev-sc-label">{sc.label}</span>
                <span className="rev-sc-sub">{sc.subtitle}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
