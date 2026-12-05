import { Component } from 'react';

const STALE = /dynamically imported module|Loading chunk|Importing a module script failed|Failed to fetch dynamically/i;

// Sits outside the settings provider, so the fallback uses plain markup (no hooks, no context) and can never crash itself.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) {
    // An old cached page asking for a file that no longer exists: clear the caches and reload once.
    if (!STALE.test(String(error?.message || ''))) return;
    try {
      if (sessionStorage.getItem('ua-stale-reload')) return;
      sessionStorage.setItem('ua-stale-reload', '1');
    } catch { return; }
    const done = () => window.location.reload();
    Promise.all([
      navigator.serviceWorker?.getRegistrations?.().then((rs) => Promise.all(rs.map((r) => r.unregister()))),
      window.caches?.keys?.().then((ks) => Promise.all(ks.map((k) => window.caches.delete(k)))),
    ]).then(done, done);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const box = { maxWidth: 520, margin: '15vh auto', padding: 24, textAlign: 'center', color: '#f2eee6', fontFamily: 'system-ui, sans-serif' };
    const btn = { margin: 6, padding: '10px 18px', border: '1px solid #d4a94a', borderRadius: 999, background: 'transparent', color: '#f2eee6', fontSize: 15, cursor: 'pointer' };
    return (
      <div className="page" role="alert" style={box}>
        <h3>This page crashed</h3>
        <p style={{ opacity: 0.7, overflowWrap: 'anywhere' }}>{String(this.state.error.message || '')}</p>
        <button type="button" style={btn} onClick={() => this.setState({ error: null })}>Try again</button>
        <button type="button" style={btn} onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
