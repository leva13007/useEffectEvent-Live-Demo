import { useState, useEffect, useRef } from 'react';
import { useEffectEvent } from 'react';

const THEME_COLORS = { blue: '#61dafb', purple: '#a78bfa', orange: '#fb923c' };
const ROOMS = ['room-alpha', 'room-beta'];

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color = '#aaa') => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-29), { id: Date.now() + Math.random(), text, color, time }]);
  };
  return { logs, add, clear: () => setLogs([]) };
}

function createConnection(roomId) {
  let timerId = null;
  let onConnectedCb = null;
  return {
    on(event, cb) { if (event === 'connected') onConnectedCb = cb; },
    connect()    { timerId = setTimeout(() => onConnectedCb?.(), 200); },
    disconnect() { clearTimeout(timerId); },
  };
}

// ❌ theme in deps → reconnects on theme change
function BugVersion({ roomId, theme, addLog }) {
  useEffect(() => {
    addLog(`▶ connecting to ${roomId}…`, '#60a5fa');
    const conn = createConnection(roomId);
    conn.on('connected', () => {
      addLog(`✅ connected`, '#4ade80');
      addLog(`🔔 notification  [${theme}]`, THEME_COLORS[theme]);
    });
    conn.connect();
    return () => { conn.disconnect(); addLog(`◀ disconnected`, '#f87171'); };
  }, [roomId, theme]);
  return null;
}

// 🔧 useRef workaround — correct, but verbose
function UseRefVersion({ roomId, theme, addLog }) {
  const themeRef = useRef(theme);

  // Step 1: keep ref in sync
  useEffect(() => {
    themeRef.current = theme;
  });

  // Step 2: read from ref inside the real Effect
  useEffect(() => {
    addLog(`▶ connecting to ${roomId}…`, '#60a5fa');
    const conn = createConnection(roomId);
    conn.on('connected', () => {
      addLog(`✅ connected`, '#4ade80');
      addLog(`🔔 notification  [${themeRef.current}]`, THEME_COLORS[themeRef.current]);
    });
    conn.connect();
    return () => { conn.disconnect(); addLog(`◀ disconnected`, '#f87171'); };
  }, [roomId]);
  return null;
}

// ✅ useEffectEvent — clean, same result
function UseEffectEventVersion({ roomId, theme, addLog }) {
  const onConnected = useEffectEvent(() => {
    addLog(`🔔 notification  [${theme}]`, THEME_COLORS[theme]);
  });

  useEffect(() => {
    addLog(`▶ connecting to ${roomId}…`, '#60a5fa');
    const conn = createConnection(roomId);
    conn.on('connected', () => {
      addLog(`✅ connected`, '#4ade80');
      onConnected();
    });
    conn.connect();
    return () => { conn.disconnect(); addLog(`◀ disconnected`, '#f87171'); };
  }, [roomId]);
  return null;
}

function LogBox({ logs, logRef, onClear, emptyHint }) {
  return (
    <>
      <div className="log-header">
        <span className="label">Log:</span>
        <button className="btn" onClick={onClear} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
      </div>
      <div className="log-box" ref={logRef} style={{ maxHeight: 130 }}>
        {logs.length === 0
          ? <span style={{ color: '#333' }}>{emptyHint}</span>
          : logs.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)
        }
      </div>
    </>
  );
}

export default function Demo9() {
  const [room, setRoom]   = useState('room-alpha');
  const [theme, setTheme] = useState('blue');
  const { logs: l1, add: a1, clear: c1 } = useLogs();
  const { logs: l2, add: a2, clear: c2 } = useLogs();
  const { logs: l3, add: a3, clear: c3 } = useLogs();
  const r1 = useRef(null); const r2 = useRef(null); const r3 = useRef(null);

  useEffect(() => { if (r1.current) r1.current.scrollTop = r1.current.scrollHeight; }, [l1]);
  useEffect(() => { if (r2.current) r2.current.scrollTop = r2.current.scrollHeight; }, [l2]);
  useEffect(() => { if (r3.current) r3.current.scrollTop = r3.current.scrollHeight; }, [l3]);

  return (
    <div className="demo-card">
      <div className="tag">Demo 9</div>
      <h2>useRef workaround vs useEffectEvent</h2>
      <p className="subtitle">
        Before <code>useEffectEvent</code> existed, everyone used a <code>useRef</code> trick to avoid stale closures.
        Same result — very different code.
      </p>

      <div className="controls">
        <div>
          <div className="label">Room</div>
          <div className="btn-row">
            {ROOMS.map(r => (
              <button key={r} className={`btn ${room === r ? 'primary' : ''}`} onClick={() => setRoom(r)}>{r}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Theme</div>
          <div className="btn-row">
            {Object.keys(THEME_COLORS).map(t => (
              <button
                key={t}
                className={`btn ${theme === t ? 'primary' : ''}`}
                style={theme === t ? { borderColor: THEME_COLORS[t] + '66', color: THEME_COLORS[t] } : {}}
                onClick={() => setTheme(t)}
              >
                ● {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <BugVersion              roomId={room} theme={theme} addLog={a1} />
      <UseRefVersion           roomId={room} theme={theme} addLog={a2} />
      <UseEffectEventVersion   roomId={room} theme={theme} addLog={a3} />

      {/* Three columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 14 }}>

        {/* col 1 — bug */}
        <div className="col-box bad">
          <div className="col-label bad">❌ theme in deps</div>
          <div className="code-block" style={{ fontSize: '0.62rem' }}>{`useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => {
    notify(theme); // captures theme
  });
  conn.connect();
  return () => conn.disconnect();
}, [roomId, theme]); // ← reconnects!`}</div>
          <LogBox logs={l1} logRef={r1} onClear={c1} emptyHint="— switch theme →" />
          <p className="warning" style={{ marginTop: 6, fontSize: '0.73rem' }}>Theme change → reconnect</p>
        </div>

        {/* col 2 — useRef workaround */}
        <div className="col-box" style={{ borderColor: '#a78bfa44' }}>
          <div className="col-label" style={{ color: '#a78bfa' }}>🔧 useRef workaround</div>
          <div className="code-block" style={{ fontSize: '0.62rem' }}>{`// 1) keep ref in sync
const themeRef = useRef(theme);
useEffect(() => {
  themeRef.current = theme;
});

// 2) read from ref
useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => {
    notify(themeRef.current); // fresh!
  });
  conn.connect();
  return () => conn.disconnect();
}, [roomId]); // ✓ no theme`}</div>
          <LogBox logs={l2} logRef={r2} onClear={c2} emptyHint="— switch theme →" />
          <p style={{ color: '#a78bfa88', marginTop: 6, fontSize: '0.73rem' }}>Works. But: 2 effects, manual sync, non-obvious intent.</p>
        </div>

        {/* col 3 — useEffectEvent */}
        <div className="col-box good">
          <div className="col-label good">✅ useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.62rem' }}>{`// 1) wrap non-reactive logic
const onConnected = useEffectEvent(() => {
  notify(theme); // always fresh
});

// 2) call it from Effect
useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => onConnected());
  conn.connect();
  return () => conn.disconnect();
}, [roomId]); // ✓ no theme`}</div>
          <LogBox logs={l3} logRef={r3} onClear={c3} emptyHint="— switch theme →" />
          <p className="success" style={{ marginTop: 6, fontSize: '0.73rem' }}>Same result. One Effect, explicit intent, linter happy.</p>
        </div>

      </div>

      <p className="note" style={{ marginTop: 12 }}>
        The <code>useRef</code> trick was the community's workaround for years.
        <code> useEffectEvent</code> is the same idea, made first-class in React 19.
      </p>
    </div>
  );
}
