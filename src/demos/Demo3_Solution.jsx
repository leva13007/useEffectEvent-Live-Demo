import { useState, useEffect, useRef } from 'react';

// useEffectEvent is available in React 19+
// If you see an error, check your React version: it must be ≥19.0
import { useEffectEvent } from 'react';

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

// ✅ CORRECT: useEffectEvent extracts non-reactive logic
function ChatRoomFixed({ roomId, theme, addLog }) {
  // onConnected is an "effect event" — not reactive
  // It always reads the LATEST theme at call time, without making theme a dependency
  const onConnected = useEffectEvent(() => {
    addLog(`🔔 Notification  [color: ${theme}]`, THEME_COLORS[theme], 'fresh');
  });

  useEffect(() => {
    addLog(`▶ Connecting to ${roomId}...`, '#60a5fa');
    const conn = createConnection(roomId);
    conn.on('connected', () => {
      addLog(`✅ Connected to ${roomId}`, '#4ade80');
      onConnected(); // reads latest theme — but does NOT re-run Effect on theme change
    });
    conn.connect();
    return () => {
      conn.disconnect();
      addLog(`◀ Disconnected from ${roomId}`, '#f87171');
    };
  }, [roomId]); // ✅ only roomId — linter is happy, logic is correct

  return null;
}

export default function Demo3() {
  const [room, setRoom]   = useState('room-alpha');
  const [theme, setTheme] = useState('blue');
  const { logs, add, clear } = useLogs();
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  return (
    <div className="demo-card">
      <div className="tag">Demo 3</div>
      <h2>Solution: <code>useEffectEvent</code></h2>
      <p className="subtitle">
        Room changes → reconnect. Theme changes → NO reconnect, notification always fresh.
      </p>

      <div className="code-block">{`const onConnected = useEffectEvent(() => {
  showNotification('Connected!', theme); // always reads latest theme
});

useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => onConnected());
  conn.connect();
  return () => conn.disconnect();
}, [roomId]); // ✅ only roomId — linter is happy`}</div>

      <ChatRoomFixed roomId={room} theme={theme} addLog={add} />

      <div className="controls">
        <div>
          <div className="label">Room</div>
          <div className="btn-row">
            {ROOMS.map(r => (
              <button key={r} className={`btn ${room === r ? 'primary' : ''}`} onClick={() => setRoom(r)}>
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

      <div
        className="notification-preview"
        style={{
          background: THEME_COLORS[theme] + '18',
          borderColor: THEME_COLORS[theme] + '55',
          color: THEME_COLORS[theme],
        }}
      >
        🔔 Notification color: <strong>{theme}</strong>
        <span className="badge fresh">FRESH</span>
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
            {l.badge === 'fresh' && <span className="badge fresh">FRESH</span>}
          </div>
        ))}
      </div>

      <p className="success">
        ✅ Switch theme → notification color updates. No disconnect, no reconnect.
        Switch room → correct reconnect with latest theme color.
      </p>
    </div>
  );
}
