import { useState, useEffect, useContext, createContext, useRef } from 'react';
import { useEffectEvent } from 'react';

// --- Shared cart context ---
const CartContext = createContext([]);

const PAGES = ['/home', '/products', '/blog', '/about'];

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color) => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-39), { id: Date.now() + Math.random(), text, color, time }]);
  };
  return { logs, add, clear: () => setLogs([]) };
}

// ❌ Without useEffectEvent — cart changes trigger new analytics events
function PageWithoutHook({ url, addLog }) {
  const items = useContext(CartContext);

  useEffect(() => {
    addLog(`📊 logVisit("${url}", cart: ${items.length})`, '#fb923c');
  }, [url, items]); // items in deps → fires on cart change too

  return null;
}

// ✅ With useEffectEvent — only URL changes trigger analytics
function PageWithHook({ url, addLog }) {
  const items = useContext(CartContext);

  const onVisit = useEffectEvent((visitedUrl) => {
    // reads latest items.length — but cart changes don't re-run this Effect
    addLog(`📊 logVisit("${visitedUrl}", cart: ${items.length})`, '#4ade80');
  });

  useEffect(() => {
    onVisit(url);
  }, [url]); // ✅ only url

  return null;
}

export default function Demo4() {
  const [url, setUrl]     = useState('/home');
  const [cart, setCart]   = useState(['React book']);
  const { logs: logs1, add: add1, clear: clear1 } = useLogs();
  const { logs: logs2, add: add2, clear: clear2 } = useLogs();
  const logRef1 = useRef(null);
  const logRef2 = useRef(null);

  useEffect(() => {
    if (logRef1.current) logRef1.current.scrollTop = logRef1.current.scrollHeight;
  }, [logs1]);
  useEffect(() => {
    if (logRef2.current) logRef2.current.scrollTop = logRef2.current.scrollHeight;
  }, [logs2]);

  const addItem   = () => setCart(c => [...c, `item-${c.length + 1}`]);
  const removeItem = () => setCart(c => c.slice(0, -1));

  return (
    <div className="demo-card">
      <div className="tag">Demo 4</div>
      <h2>Analytics: URL + Cart</h2>
      <p className="subtitle">
        Log page visits including cart size — but adding items should NOT trigger a new analytics event.
      </p>

      {/* Controls */}
      <div className="controls">
        <div>
          <div className="label">Navigate to page</div>
          <div className="btn-row">
            {PAGES.map(p => (
              <button key={p} className={`btn ${url === p ? 'primary' : ''}`} onClick={() => setUrl(p)}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Shopping cart — {cart.length} item{cart.length !== 1 ? 's' : ''}</div>
          <div className="btn-row">
            <button className="btn" onClick={addItem}>+ Add item</button>
            <button className="btn" onClick={removeItem} disabled={cart.length === 0}>− Remove item</button>
          </div>
        </div>
      </div>

      {/* Two columns: without vs with */}
      <CartContext.Provider value={cart}>
        <PageWithoutHook url={url} addLog={add1} />
        <PageWithHook    url={url} addLog={add2} />
      </CartContext.Provider>

      <div className="two-col" style={{ marginTop: 14 }}>
        <div className="col-box bad">
          <div className="col-label bad">❌ Without useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.68rem' }}>{`useEffect(() => {
  logVisit(url, items.length);
}, [url, items]); // items in deps`}</div>
          <div className="log-header">
            <span className="label">Analytics log:</span>
            <button className="btn" onClick={clear1} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={logRef1} style={{ maxHeight: 130 }}>
            {logs1.length === 0 && <span style={{ color: '#333' }}>— Navigate or add items —</span>}
            {logs1.map(l => (
              <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>
            ))}
          </div>
          <p className="warning" style={{ marginTop: 6 }}>⚠️ Cart changes trigger analytics events</p>
        </div>

        <div className="col-box good">
          <div className="col-label good">✅ With useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.68rem' }}>{`const onVisit = useEffectEvent((u) => {
  logVisit(u, items.length); // always fresh
});
useEffect(() => {
  onVisit(url);
}, [url]); // only url`}</div>
          <div className="log-header">
            <span className="label">Analytics log:</span>
            <button className="btn" onClick={clear2} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={logRef2} style={{ maxHeight: 130 }}>
            {logs2.length === 0 && <span style={{ color: '#333' }}>— Navigate or add items —</span>}
            {logs2.map(l => (
              <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>
            ))}
          </div>
          <p className="success" style={{ marginTop: 6 }}>✅ Only navigation triggers analytics — but cart size is always current</p>
        </div>
      </div>

      <p className="note" style={{ marginTop: 12 }}>
        Try: add items → notice left column fires, right doesn't. Then navigate → both fire, but right shows correct cart count.
      </p>
    </div>
  );
}
