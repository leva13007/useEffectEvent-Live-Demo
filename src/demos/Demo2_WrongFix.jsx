import { useState, useEffect, useRef } from 'react';

const THEME_COLORS = { blue: '#61dafb', purple: '#a78bfa', orange: '#fb923c' };
const ROOMS = ['room-alpha', 'room-beta', 'room-gamma'];

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color, badge) => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-39), { id: Date.now() + Math.random(), text, color, badge, time }]);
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

// ❌ WRONG FIX: theme removed from deps → stale closure
function ChatRoomStaleClosure({ roomId, theme, addLog }) {
  useEffect(() => {
    addLog(`▶ Connecting to ${roomId}...`, '#60a5fa');
    const conn = createConnection(roomId);
    conn.on('connected', () => {
      addLog(`✅ Connected to ${roomId}`, '#4ade80');
      // theme is captured at mount — never updates after that
      addLog(
        `🔔 Notification  [color: ${theme}]  ← captured at mount`,
        THEME_COLORS[theme],
        'stale',
      );
    });
    conn.connect();
    return () => {
      conn.disconnect();
      addLog(`◀ Disconnected from ${roomId}`, '#f87171');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]); // ← theme removed, linter suppressed

  return null;
}

export default function Demo2() {
  const [room, setRoom]             = useState('room-alpha');
  const [theme, setTheme]           = useState('blue');
  const [capturedTheme, setCaptured] = useState('blue'); // tracks what's actually in closure
  const { logs, add, clear } = useLogs();
  const logRef = useRef(null);

  // Track the "captured" theme (what the closure actually holds)
  const capturedRef = useRef(theme);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const handleRoomChange = (r) => {
    capturedRef.current = theme; // new mount captures current theme
    setCaptured(theme);
    setRoom(r);
  };

  return (
    <div className="demo-card">
      <div className="tag">Demo 2</div>
      <h2>Wrong Fix: remove <code>theme</code> from deps</h2>
      <p className="subtitle">
        No more reconnections — but the notification color is stale (stuck at mount time).
      </p>

      <div className="code-block">{`useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => {
    showNotification('Connected!', theme); // ← STALE: closure captures theme at mount
  });
  conn.connect();
  return () => conn.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [roomId]); // linter suppressed — bad idea`}</div>

      <ChatRoomStaleClosure roomId={room} theme={theme} addLog={add} />

      <div className="controls">
        <div>
          <div className="label">Room</div>
          <div className="btn-row">
            {ROOMS.map(r => (
              <button key={r} className={`btn ${room === r ? 'primary' : ''}`} onClick={() => handleRoomChange(r)}>
                {r}
              </button>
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

      <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
        <div
          className="notification-preview"
          style={{
            flex: 1,
            background: THEME_COLORS[theme] + '18',
            borderColor: THEME_COLORS[theme] + '55',
            color: THEME_COLORS[theme],
          }}
        >
          Current theme: <strong>{theme}</strong>
        </div>
        <div
          className="notification-preview"
          style={{
            flex: 1,
            background: THEME_COLORS[capturedTheme] + '18',
            borderColor: THEME_COLORS[capturedTheme] + '55',
            color: THEME_COLORS[capturedTheme],
          }}
        >
          Closure captured: <strong>{capturedTheme}</strong>
          {capturedTheme !== theme && <span className="badge stale">STALE</span>}
        </div>
      </div>

      <div className="log-header">
        <span className="label">Connection log:</span>
        <button className="btn" onClick={clear}>Clear</button>
      </div>
      <div className="log-box" ref={logRef}>
        {logs.length === 0 && <span style={{ color: '#333' }}>— Switch room or theme to see events —</span>}
        {logs.map(l => (
          <div key={l.id} style={{ color: l.color }}>
            {l.time}  {l.text}
            {l.badge === 'stale' && <span className="badge stale">STALE</span>}
          </div>
        ))}
      </div>

      <p className="warning">
        ⚠️ Switch theme → switch room. The notification in the log still shows the OLD color.
        Stale closure — React sees only the value captured at mount time.
      </p>
    </div>
  );
}
