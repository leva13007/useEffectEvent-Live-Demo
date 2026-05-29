import { useState, useEffect, useRef } from 'react';
import { useEffectEvent } from 'react';

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color = '#aaa') => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-39), { id: Date.now() + Math.random(), text, color, time }]);
  };
  return { logs, add, clear: () => setLogs([]) };
}

const STREAMS = ['stream-alpha', 'stream-beta', 'stream-gamma'];
const USERNAMES = ['Slava', 'Oleh', 'Guest', 'Anonymous'];
const FAKE_VIEWERS = ['Oleksandr', 'Dmytro', 'Yuliia', 'Ivan', 'Nataliia', 'Mykola', 'Oksana', 'Bohdan', 'Daria', 'Andrii'];

// ❌ username in deps → reconnects to stream on every name change
function StreamBug({ streamId, username, addLog }) {
  useEffect(() => {
    addLog(`📡 Connected to ${streamId}`, '#60a5fa');
    const id = setInterval(() => {
      const viewer = FAKE_VIEWERS[Math.floor(Math.random() * FAKE_VIEWERS.length)];
      addLog(`👋 ${viewer} joined  [host: ${username}]`, '#fb923c');
    }, 1200);
    return () => {
      clearInterval(id);
      addLog(`📴 Disconnected from ${streamId}`, '#f87171');
    };
  }, [streamId, username]); // ← username triggers reconnect

  return null;
}

// ✅ useEffectEvent reads username at call time — no reconnect
function StreamFixed({ streamId, username, addLog }) {
  const onViewerJoined = useEffectEvent((viewer) => {
    addLog(`👋 ${viewer} joined  [host: ${username}]`, '#4ade80');
  });

  useEffect(() => {
    addLog(`📡 Connected to ${streamId}`, '#60a5fa');
    const id = setInterval(() => {
      const viewer = FAKE_VIEWERS[Math.floor(Math.random() * FAKE_VIEWERS.length)];
      onViewerJoined(viewer);
    }, 1200);
    return () => {
      clearInterval(id);
      addLog(`📴 Disconnected from ${streamId}`, '#f87171');
    };
  }, [streamId]); // ✅ only streamId

  return null;
}

export default function Demo7() {
  const [streamId, setStreamId] = useState('stream-alpha');
  const [username, setUsername] = useState('Slava');
  const { logs: logs1, add: add1, clear: clear1 } = useLogs();
  const { logs: logs2, add: add2, clear: clear2 } = useLogs();
  const ref1 = useRef(null);
  const ref2 = useRef(null);

  useEffect(() => {
    if (ref1.current) ref1.current.scrollTop = ref1.current.scrollHeight;
  }, [logs1]);
  useEffect(() => {
    if (ref2.current) ref2.current.scrollTop = ref2.current.scrollHeight;
  }, [logs2]);

  return (
    <div className="demo-card">
      <div className="tag">Demo 7</div>
      <h2>Live Stream: username change without reconnect</h2>
      <p className="subtitle">
        Viewers join the stream every 1.2s. Changing your display name should not disconnect and reconnect.
      </p>

      <div className="controls">
        <div>
          <div className="label">Stream</div>
          <div className="btn-row">
            {STREAMS.map(s => (
              <button key={s} className={`btn ${streamId === s ? 'primary' : ''}`} onClick={() => setStreamId(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Your display name (host)</div>
          <div className="btn-row">
            {USERNAMES.map(u => (
              <button
                key={u}
                className={`btn ${username === u ? 'primary' : ''}`}
                onClick={() => setUsername(u)}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      <StreamBug   streamId={streamId} username={username} addLog={add1} />
      <StreamFixed streamId={streamId} username={username} addLog={add2} />

      <div className="two-col" style={{ marginTop: 14 }}>
        <div className="col-box bad">
          <div className="col-label bad">❌ username in deps</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`useEffect(() => {
  connect(streamId);
  onViewerJoin((viewer) => {
    log(viewer, username); // captures username
  });
  return () => disconnect(streamId);
}, [streamId, username]); // ← reconnects!`}</div>
          <div className="log-header">
            <span className="label">Stream log:</span>
            <button className="btn" onClick={clear1} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref1} style={{ maxHeight: 140 }}>
            {logs1.length === 0 && <span style={{ color: '#333' }}>— Change name or switch stream —</span>}
            {logs1.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="warning" style={{ marginTop: 6 }}>⚠️ Name change → 📴 disconnect + 📡 reconnect</p>
        </div>

        <div className="col-box good">
          <div className="col-label good">✅ useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`const onViewerJoined = useEffectEvent((viewer) => {
  log(viewer, username); // always fresh
});
useEffect(() => {
  connect(streamId);
  onViewerJoin((v) => onViewerJoined(v));
  return () => disconnect(streamId);
}, [streamId]); // ✅ username not needed`}</div>
          <div className="log-header">
            <span className="label">Stream log:</span>
            <button className="btn" onClick={clear2} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref2} style={{ maxHeight: 140 }}>
            {logs2.length === 0 && <span style={{ color: '#333' }}>— Change name or switch stream —</span>}
            {logs2.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="success" style={{ marginTop: 6 }}>✅ Name reads fresh — stream stays connected</p>
        </div>
      </div>

      <p className="note">Try: wait for viewers → change your name → left disconnects, right stays live. Switch stream → both reconnect correctly.</p>
    </div>
  );
}
