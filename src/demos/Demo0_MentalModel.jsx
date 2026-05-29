import { useState, useEffect, useRef } from 'react';

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color = '#aaa') => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-39), { id: Date.now() + Math.random(), text, color, time }]);
  };
  return { logs, add, clear: () => setLogs([]) };
}

export default function Demo0() {
  const [count, setCount] = useState(0);
  const { logs: eventLogs, add: addEvent, clear: clearEvent } = useLogs();
  const { logs: effectLogs, add: addEffect, clear: clearEffect } = useLogs();
  const ref1 = useRef(null);
  const ref2 = useRef(null);

  useEffect(() => {
    addEffect(`↻ Effect ran  [count = ${count}]`, '#61dafb');
  }, [count]);

  useEffect(() => {
    if (ref1.current) ref1.current.scrollTop = ref1.current.scrollHeight;
  }, [eventLogs]);
  useEffect(() => {
    if (ref2.current) ref2.current.scrollTop = ref2.current.scrollHeight;
  }, [effectLogs]);

  const handleClick = () => {
    addEvent(`🖱 onClick fired  [count was ${count}]`, '#fb923c');
    setCount(c => c + 1);
  };

  return (
    <div className="demo-card">
      <div className="tag">Demo 0</div>
      <h2>Mental Model: Events vs Effects</h2>
      <p className="subtitle">
        Event handlers fire once per intention. Effects sync automatically with reactive values.
      </p>

      <div className="two-col">
        <div className="col-box" style={{ borderColor: '#fb923c44' }}>
          <div className="col-label" style={{ color: '#fb923c' }}>Event Handler</div>
          <div className="code-block" style={{ fontSize: '0.68rem' }}>{`<button onClick={() => {
  setCount(c => c + 1); // fires ONCE
  showToast('clicked!');
}}>
  +1
</button>`}</div>
          <div className="log-header">
            <span className="label">Fires when:</span>
            <button className="btn" onClick={clearEvent} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref1} style={{ maxHeight: 140 }}>
            {eventLogs.length === 0 && <span style={{ color: '#333' }}>— Click the button below —</span>}
            {eventLogs.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p style={{ color: '#fb923c88', fontSize: '0.75rem', marginTop: 6 }}>
            Fires <strong>once</strong> — only on user intent.
          </p>
        </div>

        <div className="col-box" style={{ borderColor: '#61dafb44' }}>
          <div className="col-label" style={{ color: '#61dafb' }}>Effect</div>
          <div className="code-block" style={{ fontSize: '0.68rem' }}>{`useEffect(() => {
  // runs after every count change
  analytics.track(count);
}, [count]); // ← reactive dep`}</div>
          <div className="log-header">
            <span className="label">Fires when:</span>
            <button className="btn" onClick={clearEffect} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref2} style={{ maxHeight: 140 }}>
            {effectLogs.length === 0 && <span style={{ color: '#333' }}>— Effect fires on mount —</span>}
            {effectLogs.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p style={{ color: '#61dafb88', fontSize: '0.75rem', marginTop: 6 }}>
            Fires <strong>automatically</strong> — every time <code>count</code> changes.
          </p>
        </div>
      </div>

      <div style={{ textAlign: 'center', margin: '16px 0' }}>
        <span style={{ color: '#555', fontSize: '0.85rem', marginRight: 12 }}>count = {count}</span>
        <button className="btn primary" onClick={handleClick} style={{ fontSize: '1rem', padding: '8px 22px' }}>
          +1
        </button>
      </div>

      <div style={{ background: '#0c0c14', border: '1px solid #2a1a4a', borderRadius: 8, padding: 14 }}>
        <div style={{ color: '#a78bfa', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
          The Tension — why useEffectEvent exists
        </div>
        <p style={{ color: '#888', fontSize: '0.82rem', marginBottom: 6 }}>
          Your Effect must sync with <code>roomId</code> — but it also <em>reads</em> <code>theme</code> to show a notification.
        </p>
        <p style={{ color: '#888', fontSize: '0.82rem', marginBottom: 0 }}>
          Add <code>theme</code> to deps → unnecessary reconnects.&nbsp;
          Remove it → stale values.&nbsp;
          <strong style={{ color: '#a78bfa' }}>useEffectEvent</strong> = reads latest value, without being reactive to it.
        </p>
      </div>
    </div>
  );
}
