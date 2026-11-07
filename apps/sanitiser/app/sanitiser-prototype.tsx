'use client';

import { useEffect, useRef } from 'react';
import { mountSanitiserPrototype } from './prototype';

export default function SanitiserPrototype() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    return mountSanitiserPrototype(root);
  }, []);

  return (
    <div ref={rootRef}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <a className="brand" href="/portfolio/sanitiser/" aria-label="Sanitiser home">
          <span className="brand-mark" aria-hidden="true">
            s<span>✳</span>
          </span>
          sanitiser<span className="brand-dot">.</span>
        </a>
        <div className="header-right">
          <span className="prototype-label">INTERACTIVE PROTOTYPE</span>
          <span className="avatar" aria-label="Demo workspace">
            DW
          </span>
        </div>
      </header>
      <nav className="workflow" aria-label="Sanitisation progress">
        <ol id="steps" />
      </nav>
      <main id="main" tabIndex={-1} />
      <footer className="app-footer">
        <span>
          <span className="status-dot" />
          Local demo · files stay in this browser
        </span>
        <details className="demo-controls">
          <summary>Demo controls</summary>
          <div className="demo-options">
            <label>
              <input id="fail-request" type="checkbox" /> Fail the next simulated request
            </label>
            <label>
              <input id="empty-findings" type="checkbox" /> Return no findings on the next scan
            </label>
            <p>
              Session, upload, analysis and approval calls are simulated. No backend is connected.
            </p>
          </div>
        </details>
        <span>Thoughtfully shared. Carefully protected.</span>
      </footer>
      <div id="announcement" className="sr-only" role="status" aria-live="polite" />
      <div id="toast" className="toast" role="status" hidden />
    </div>
  );
}
